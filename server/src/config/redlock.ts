import Redlock from "redlock"
import redis from "./redis"

const redlock = new Redlock(
  [redis as any],
  {
    retryCount: 3,
    retryDelay: 200
  }
)

export default redlock