import { isMain, j, main, need } from './lib.mjs'

export function build(args) {
  need(args, 1, 'node start.mjs <space name> [profileId]')
  const [name, profileId] = args
  if (!profileId) {
    return String.raw`
const task = await taskSpace(${j(name)});
console.log(JSON.stringify({ spaceId: task.spaceId }));
`
  }
  return String.raw`
let task;
try {
  task = await taskSpace(${j(name)}, { profileId: ${j(profileId)} });
} catch (e) {
  if (!/already exists/.test(String(e?.message ?? e))) throw e;
  task = await taskSpace(${j(name)});
}
console.log(JSON.stringify({ spaceId: task.spaceId }));
`
}

if (isMain(import.meta.url)) main(build)
