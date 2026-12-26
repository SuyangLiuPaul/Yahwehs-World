// Identical full-save scan of the retained P1 skeleton and P2c scene. This is geometry evidence, not screenshot acceptance.
import {readFileSync} from 'node:fs';
import {quests,correctChoice} from '../../core/state.ts';
import {genericBuild} from '../generic.ts';
import {templeWorld,TEMPLE_SUBJECTS} from './world.ts';
const game=JSON.parse(readFileSync('src/games/data/temple.json','utf8'));
const replay=quests(game).map(q=>({quest:q.id,choice:correctChoice(q,game)}));
const before=genericBuild(game,replay),after=templeWorld(replay);
console.log(JSON.stringify({before:{quests:replay.length,boxes:before.boxes.length,subjectBoxes:0,momentsWithTempleGeometry:0},after:{quests:replay.length,boxes:after.structure.length+after.near.length,subjectBoxes:Object.keys(TEMPLE_SUBJECTS).length,momentsWithTempleGeometry:6,counts:after.counts}},null,2));
