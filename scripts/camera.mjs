// This controller issues the same two analogue axes and action bits available
// to players. It deliberately dwells near a young reef, or the island's
// heart, so the camera can linger. It cannot alter the simulation frame.
import {Pilot, buy} from '../tests/pilot.mjs'

export class CameraPilot extends Pilot {
  constructor(game,side=-1,linger=0){
    super(game,{side,digital:false})
    this.linger=linger
    this.wait=0
    this.lastReefs=0
  }
  next(game){
    buy(game)
    if(game.lost)throw Error('Tank empty at '+game.time)
    if(game.reefs!==this.lastReefs){
      this.lastReefs=game.reefs
      this.wait=game.time+this.linger
    }
    if(game.time<3.2||game.time<this.wait)return [0,0,8]
    if(game.phase===7)return [0,0,8]
    const [x,y,act]=this.input(game)
    if(!game.reefs)return [x,y,act&9]
    return [x,y,act]
  }
}
