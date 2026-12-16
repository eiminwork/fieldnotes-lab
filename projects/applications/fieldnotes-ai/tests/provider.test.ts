import { test, expect } from 'bun:test';
import { apiError, asError, requiresReauthentication, ChatGPTError } from '../vendor/siwc/src/errors';
import { listModels } from '../vendor/siwc/src/models';

test('provider distinguishes plan limits eligibility and authentication expiry without leaking echoed content',()=>{
  const secret='private source fragment never log';
  const limit=apiError({error:{code:'subscription_sharing_usage_limit_exceeded',message:secret}},429);
  expect(limit.message).toContain('sharing limit');expect(limit.message).not.toContain(secret);expect(limit.retryable).toBe(false);
  expect(apiError({error:'subscription_sharing_user_not_eligible'},403).message).toContain('not available');
  const expired=apiError({error:'refresh_token_expired'},401);expect(requiresReauthentication(expired)).toBe(true);
  expect(requiresReauthentication(apiError({error:'api_error'},401))).toBe(false);
  expect(JSON.stringify(apiError({detail:[{input:secret,loc:['body','input'],type:'list_type'}]},422).toJSON())).not.toContain(secret);
  expect(asError(new DOMException('secret detail','AbortError')).code).toBe('cancelled');
});

test('model discovery uses the official endpoint, validates listings and surfaces errors with a mocked transport',async()=>{
  const original=globalThis.fetch;
  try{
    let url='';
    globalThis.fetch=(async(input: string|URL|Request)=>{url=String(input);return Response.json({models:[{slug:'example-model',display_name:'Example model',visibility:'list'},{slug:'hidden',display_name:'Hidden',visibility:'hidden'}]});}) as unknown as typeof fetch;
    expect(await listModels('synthetic-not-a-token',new AbortController().signal)).toEqual([{slug:'example-model',displayName:'Example model'}]);expect(url).toBe('https://api.openai.com/v1/models');
    globalThis.fetch=(async()=>Response.json({models:[{visibility:'list'}]})) as unknown as typeof fetch;
    await expect(listModels('synthetic',new AbortController().signal)).rejects.toThrow('incomplete');
    globalThis.fetch=(async()=>Response.json({error:{code:'subscription_sharing_usage_limit_exceeded'}},{status:429})) as unknown as typeof fetch;
    await expect(listModels('synthetic',new AbortController().signal)).rejects.toThrow('sharing limit');
    globalThis.fetch=(async(_input: string|URL|Request,options?:RequestInit)=>{options?.signal?.throwIfAborted();throw new TypeError('network unavailable');}) as unknown as typeof fetch;
    const controller=new AbortController();controller.abort();
    try {await listModels('synthetic',controller.signal);throw Error('Expected cancellation');}catch(e){expect(e).toBeInstanceOf(ChatGPTError);expect((e as ChatGPTError).code).toBe('cancelled');}
  }finally{globalThis.fetch=original;}
});
