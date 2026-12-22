import {get,put,del,list,BlobPreconditionFailedError} from '@vercel/blob'
const base={access:'private',addRandomSuffix:false}
export function fail(message,status=400){throw Object.assign(new Error(message),{status})}
export async function read(path,tag){
 const b=await get(path,{access:'private',useCache:false,headers:{'Accept-Encoding':'identity'},...tag?{ifNoneMatch:tag}:{}})
 if(!b)return null
 if(b.statusCode===304)return {unchanged:true}
 return {data:await new Response(b.stream).json(),etag:b.blob.etag}
}
export async function write(path,data,tag){
 try{
 let body=JSON.stringify(data)
 if(Buffer.byteLength(body)>3200000)fail('Workspace size limit reached. Export your records before adding more.')
 const r=await put(path,body,{...base,contentType:'application/octet-stream',...tag?{allowOverwrite:true,ifMatch:tag}:{}})
 return r.etag
 }catch(e){
 if(e instanceof BlobPreconditionFailedError||/already exists|condition|etag|conflict/i.test(e.message))fail('Records changed on another device. Refresh before submitting again.',409)
 throw e
 }
}
export async function photo(path,data){
 if(!data)return get(path,{access:'private'})
 return put(path,data,{...base,contentType:'image/jpeg'})
}
export {del,list}
