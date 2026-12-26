import {clampLevel,difficultyFor} from './learning-levels.js';

// A learning preference is not a grant of enrollment or classroom permissions.
export async function persistStartingLevel(auth,value,{setup=false}={}){
 const familiarity=clampLevel(value);
 const data={bidayaat_starting_level:familiarity};
 if(setup)data.bidayaat_setup_pending=false;
 const result=await auth.updateUser({data});
 if(result.error)throw result.error;
 if(!result.data?.user)throw new Error('Account update could not be confirmed.');
 return result.data.user;
}
export function restoreStartingLevel({saved,remote,metadata={},intent}={}){
 const preferred=metadata.bidayaat_starting_level;
 const familiarity=clampLevel(preferred||1);
 const base=saved||(preferred?{...remote,familiarity,level:difficultyFor(familiarity)}:remote)||{familiarity,level:difficultyFor(familiarity)};
 if(!intent)return base;
 const chosen=clampLevel(intent);
 return {...base,familiarity:chosen,level:difficultyFor(chosen)};
}
