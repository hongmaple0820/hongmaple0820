import test from "node:test";
import assert from "node:assert/strict";
import { validateManifest, sha256 } from "./capture-audit-core.mjs";
test("manifest validation accepts unique HTTPS targets",()=>assert.equal(validateManifest({schemaVersion:1,sites:[{id:"one",url:"https://example.com",minTextLength:80}]}).sites.length,1));
test("manifest rejects duplicate ids and non-HTTPS targets",()=>{assert.throws(()=>validateManifest({schemaVersion:1,sites:[{id:"x",url:"https://a.com",minTextLength:80},{id:"x",url:"https://b.com",minTextLength:80}]}));assert.throws(()=>validateManifest({schemaVersion:1,sites:[{id:"x",url:"http://a.com",minTextLength:80}]}));});
test("screenshot hashes are deterministic",()=>assert.equal(sha256(Buffer.from("maple")),sha256(Buffer.from("maple"))));
