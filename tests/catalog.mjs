import assert from 'node:assert/strict';
import {validateCatalog,displayTitle,isAudioPath,songKey} from '../src/song-catalog.mjs';
const id='a'.repeat(24),item={id,en:'Song',ar:'أغنية',path:'songs/audio/'+id+'.mp3'};
assert.deepEqual(validateCatalog([item]),[item]);assert.equal(displayTitle(item),'Song / أغنية');assert.equal(songKey(item),'song:'+id);
assert.throws(()=>validateCatalog([item,item]));assert.throws(()=>validateCatalog([{...item,path:'https://example.com/a.mp3'}]));assert.equal(isAudioPath('songs/audio/../a.mp3'),false);
console.log('Published catalog validation passed');
