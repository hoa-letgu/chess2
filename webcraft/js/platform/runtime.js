'use strict';
const BHPlatform={
  native:!!globalThis.Capacitor?.isNativePlatform?.(),token:'',base:new URL('../../',document.currentScript.src).href,
  backend(){const value=globalThis.BH_APP_CONFIG?.backend;if(!value)throw Error(BH_MOBILE_VI.backend);const url=new URL(value);const dev=globalThis.BH_APP_CONFIG?.development&&['127.0.0.1','localhost','10.0.2.2'].includes(url.hostname);if(url.protocol!=='https:'&&!(dev&&url.protocol==='http:'))throw Error(BH_MOBILE_VI.https);if(url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error(BH_MOBILE_VI.address);return url.origin;},
  socketURL(namespace){return this.native?this.backend()+namespace:namespace;},socketAuth(){return this.native?{bhMobileToken:this.token}:{};},
};
(() => {
  if(!BHPlatform.native)return;const fetchOriginal=window.fetch.bind(window);
  window.fetch=async(input,init={})=>{
    const url=new URL(typeof input==='string'||input instanceof URL?input:input.url,location.href),own=new URL(location.href);if(url.protocol!==own.protocol||url.host!==own.host)return fetchOriginal(input,init);
    let path=url.pathname;const auth=/^\/api\/arena\/(?:auth\/(login|register|logout)|me)$/.exec(path);if(auth)path='/api/blockhaven/mobile/auth/'+(auth[1]??'me');if(!path.startsWith('/api/blockhaven/'))return fetchOriginal(input,init);
    const headers=new Headers(input instanceof Request?input.headers:undefined);new Headers(init.headers).forEach((v,k)=>headers.set(k,v));headers.set('X-Arena-Request','1');headers.set('X-BH-App-Origin',own.protocol+'//'+own.host);if(BHPlatform.token&&!headers.has('Authorization'))headers.set('Authorization','BHSession '+BHPlatform.token);
    const options={...init,headers,credentials:'omit',redirect:'error'};if(input instanceof Request){options.method??=input.method;if(!['GET','HEAD'].includes(options.method)&&options.body===undefined)options.body=await input.clone().arrayBuffer();}
    const response=await fetchOriginal(BHPlatform.backend()+path+url.search,options);
    if(auth&&response.ok){const result=await response.clone().json();if(result.token)BHPlatform.token=result.token;if(auth[1]==='logout')BHPlatform.token='';}
    return response;
  };
})();
