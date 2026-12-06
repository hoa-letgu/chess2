import express from '../../api/node_modules/express/index.js';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {installArena} from '../../api/arena/server.js';
const app=express(),server=createServer(app),runtime=installArena(app,server,{dbPath:join(tmpdir(),'blockhaven-community-repo-qa.sqlite'),blockhaven:{storageDir:join(tmpdir(),'blockhaven-community-repo-qa-files'),origins:['http://127.0.0.1:5187']}});
server.listen(5188,'127.0.0.1',()=>console.log('QA remote repository: http://localhost:5188/blockhaven/community/'));
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await runtime.close();process.exit(0);});
