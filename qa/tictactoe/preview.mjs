import express from '../../api/node_modules/express/index.js';
import {Server} from '../../api/node_modules/socket.io/dist/index.js';
import {createServer} from 'node:http';
import {installArena} from '../../api/arena/server.js';
const app=express(),http=createServer(app),arena=installArena(app,http,{dbPath:':memory:'}),legacy=new Server(http);
http.listen(3004,'127.0.0.1',()=>console.log('Tic Tac Toe QA ready 3004'));
process.on('SIGINT',async()=>{legacy.close();await arena.close();http.close();process.exit(0);});
