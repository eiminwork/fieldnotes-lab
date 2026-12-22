import test from "node:test";
import assert from "node:assert/strict";
import { sequence, mapping, relationships, latestCell } from "../site/algorithm-visuals.js";
import { algorithmFamily } from "./algorithm-pages.mjs";

test("recorded arrays, temporary buffers and nested buckets parse without execution", () => {
  assert.deepEqual(sequence('[8,3,2]'), [8,3,2]);
  assert.deepEqual(sequence('[—,3,—]'), ['—','3','—']);
  assert.deepEqual(sequence('[["a","b"],[],["c"]]'), [['a','b'],[],['c']]);
  assert.deepEqual(sequence('[]'), []);
  for (const bad of ['["broken]', '[x();]', '{"a":1}', '[[[[1]]]]', 'eval("x")']) assert.equal(sequence(bad), null);
});

test("mapping snapshots allow only bounded simple recorded values", () => {
  assert.deepEqual(mapping('{"s":0,"a":2}'), [['s',0],['a',2]]);
  assert.deepEqual(mapping('{"a":["b","c"]}'), [['a',['b','c']]]);
  assert.equal(mapping('{"__proto__":{"polluted":true}}'), null);
  assert.equal(mapping('{"a":{"nested":1}}'), null);
});

test("node relationships preserve IDs, weights, directedness and self loops", () => {
  const graph = relationships('A:7, B:2', 'A>B:4, B~A:2, A>A:1');
  assert.deepEqual(graph.nodes, [{id:'A',label:'7'},{id:'B',label:'2'}]);
  assert.equal(graph.edges.length, 3);
  assert.equal(graph.edges[0].weight, '4');
  assert.equal(graph.edges[0].directed, true);
  assert.equal(graph.edges[1].directed, false);
  assert.deepEqual(relationships('["s","g"]', 's>g').nodes.map(n=>n.id), ['s','g']);
  assert.equal(relationships('A,A', ''), null);
  assert.equal(relationships('A', 'A>B'), null);
  assert.equal(relationships('<script>', ''), null);
});

test("an earlier snapshot retains its provenance instead of inventing missing updates", () => {
  const rows = [['1','[2,1]'],['2',''],['3','[1,2]']];
  assert.deepEqual(latestCell(['step','array'], rows, 1, n=>n==='array'), {text:'[2,1]',row:0,name:'array'});
  assert.equal(latestCell(['step','array'], rows, 2, n=>n==='array').row, 2);
  assert.equal(latestCell(['step','array'], rows, 1, n=>n==='heap'), null);
});

test("families distinguish structures, state-space search and theory", () => {
  for (const [id, family] of [['binary-search','array-search'],['merge-sort','sorting'],['stack','linked'],['postfix-evaluation','expressions'],['hash-table-chaining','hash'],['binary-heap','tree'],['tree-based-search','state-space'],['dijkstra','graph']]) assert.equal(algorithmFamily({id}),family);
  assert.equal(algorithmFamily({id:'computational-complexity-theory',tags:['theory']}),'theory');
});
