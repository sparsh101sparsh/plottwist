let ready;
function database(){
    if (!ready) ready=new Promise((resolve,reject)=>{
        const request=indexedDB.open("plottwist",2); 
        request.onupgradeneeded=event=>{
            const db=request.result;
            if (event.oldVersion<1) db.createObjectStore("stories",{keyPath:"id"});
            if(event.oldVersion<2) db.createObjectStore("progress",{keyPath:"id"}).createIndex("storyId","storyId");
        };
        request.onerror=()=>reject(request.error);
        request.onsuccess=()=>{
            const db=request.result;
            db.onversionchange=()=>{db.close();ready=null;};
            resolve(db);
        };
    }).catch(error=>{ready=null;throw error;});
    return ready;
}


async function transaction(stores,mode,work){ 
  const db=await database(); 
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(stores,mode);
    tx.onabort=()=>reject(tx.error || new Error("The local save was interrupted."));
    try {
      const request=work(tx);
      tx.oncomplete=()=>resolve(request?.result);
     } catch (error){
      tx.abort();
      reject(error);
    }
  });
}

export const getStories=()=>transaction(["stories"],"readonly",tx=>tx.objectStore("stories").getAll());
export const putStory=story=>transaction(["stories"],"readwrite",tx=>tx.objectStore("stories").put(story));
export const getSessions=()=>transaction(["progress"],"readonly",tx=>tx.objectStore("progress").getAll());
export const putSession=session=>transaction(["progress"],"readwrite",tx=>tx.objectStore("progress").put(session));


export function deleteStory(id) {
    return transaction(["stories","progress"],"readwrite",tx=>{
        const progress=tx.objectStore("progress");
        const request=progress.index("storyId").openKeyCursor(id);
        request.onsuccess=()=>{
             const cursor=request.result;
            if( cursor) { progress.delete(cursor.primaryKey);cursor.continue(); }
        }; 
        return tx.objectStore("stories").delete(id);
    });
}

