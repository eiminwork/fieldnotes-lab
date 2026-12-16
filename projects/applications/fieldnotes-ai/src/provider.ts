import { createChatGPT, type ChatGPTClient } from '../vendor/siwc/src/index';
import { randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';
import type { SecretStorage } from 'vscode';

export interface Provider { name: string; models(signal?: AbortSignal): Promise<{slug:string;displayName:string}[]>; request(model: string, instructions: string, input: string, signal: AbortSignal, delta?: (text:string)=>void): Promise<string> }
export class MockProvider implements Provider {
  name = 'Deterministic mock (not a real model)';
  async models() { return [{ slug: 'mock', displayName: 'Deterministic mock' }]; }
  async request(_model: string, _instructions: string, _input: string, signal: AbortSignal, delta?: (text: string)=>void) {
    signal.throwIfAborted();
    if(_instructions.includes('Return ONLY a JSON object')){
      const input=JSON.parse(_input),c=input.contextual;
      return JSON.stringify({exerciseId:c.exercise.id,snapshotId:c.snapshot.id,required:true,type:'question',message:'[MOCK: no inference] Explain the next step before coding.',explanation:'Deterministic synthetic guidance, not a judgment about correctness.',location:c.snapshot.files[0]&&!c.snapshot.files[0].missing?{file:c.snapshot.files[0].file,line:0}:undefined,evidence:['exercise'],nextAction:'Explain one requirement in your own words.',question:'What is the smallest permitted input?',limitation:'Fixed mock response; no live source reasoning.'});
    }
    const result = '[MOCK: no model inference] What invariant should hold before and after each iteration? Try the smallest permitted input and a boundary input. This is a fixed practice prompt, not a confirmed issue in your code.';
    delta?.(result); return result;
  }
}
export class ChatGPTProvider implements Provider {
  name = 'ChatGPT plan';
  readonly client: ChatGPTClient;
  constructor(storageDir: string, secrets: SecretStorage, openBrowser: (url:string)=>Promise<void>) {
    const keyName = 'siwc.encryption-key.v1';
    const getKey = async (create: boolean): Promise<Buffer> => {
      let key = await secrets.get(keyName);
      if (!key && create) { key = randomBytes(32).toString('base64'); await secrets.store(keyName, key); }
      if (!key) throw Error('ChatGPT credential key unavailable; existing encrypted data was preserved');
      const buffer = Buffer.from(key, 'base64'); if (buffer.length !== 32) throw Error('Invalid credential encryption key'); return buffer;
    };
    this.client = createChatGPT({ appName: 'Fieldnotes AI', appId: 'fieldnotes-ai', redirectPort: 0, sendHostId: true, storageDir, openBrowser,
      credentialEncryption: { id: 'fieldnotes-vscode-secretstorage-aes256gcm-v1', isAvailable: () => true,
        async encrypt(plaintext) { const key = await getKey(true), nonce = randomBytes(12), cipher = createCipheriv('aes-256-gcm', key, nonce); const data = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]); return Buffer.concat([nonce, cipher.getAuthTag(), data]); },
        async decrypt(ciphertext) { const key = await getKey(false), data = Buffer.from(ciphertext); if (data.length < 28) throw Error('Invalid encrypted credentials'); const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(0,12)); decipher.setAuthTag(data.subarray(12,28)); return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8'); }
      }
    });
  }
  models(signal?: AbortSignal) { return this.client.listModels({ signal }); }
  async request(model: string, instructions: string, input: string, signal: AbortSignal, delta?: (text:string)=>void) {
    if (!(await this.client.getSession()).sharing) throw Error('Connect ChatGPT and grant ChatGPT plan usage permission first. Identity sign-in alone is insufficient.');
    return (await this.client.streamResponse({ model, instructions, input, signal, onDelta: delta })).text;
  }
}
