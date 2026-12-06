export async function playerApi<T=Record<string,unknown>>(path:string,body?:unknown):Promise<T>{
  const response=await fetch(`/api/arena${path}`,{credentials:'same-origin',headers:{'Content-Type':'application/json','X-Arena-Request':'1'},...(body===undefined?{}:{method:'POST',body:JSON.stringify(body)})});
  const data=await response.json();if(!response.ok)throw Error(data.error??'Không thể xử lý yêu cầu.');return data as T;
}
