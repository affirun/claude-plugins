import { isMain, j, main, need } from './lib.mjs'

export function build(args) {
  need(args, 1, 'node finish.mjs <space name>')
  const [name] = args
  return String.raw`
const entry = (await listTaskSpaces()).find((s) => s.name === ${j(name)} && s.ownership === "agent");
if (!entry) {
  console.log(JSON.stringify({ closed: false, reason: "no space of this run is open" }));
} else {
  const task = await taskSpace(entry.id);
  await task.finish({ keep: [] });
  console.log(JSON.stringify({ closed: true, spaceId: entry.id }));
}
`
}

if (isMain(import.meta.url)) main(build)
