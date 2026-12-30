// 첫 화면에 보이는 Go "대충 읽기" 레슨 열두 개의 순서. 이름과 설명은 messages의 picker.path.lessons.
// round는 content/go/curriculum.json의 회차 id다. 레슨이 늘거나 순서가 바뀌면 test/landing-path.test.ts가 알려 준다.
export const PATH = [
  { key: 'hello', round: 'hello-world' },
  { key: 'variables', round: 'variables' },
  { key: 'functions', round: 'functions' },
  { key: 'flow', round: 'if-for' },
  { key: 'slice', round: 'slices' },
  { key: 'map', round: 'maps' },
  { key: 'struct', round: 'structs' },
  { key: 'errors', round: 'errors' },
  { key: 'library', round: 'stdlib' },
  { key: 'tests', round: 'read-tests' },
  { key: 'file', round: 'read-file' },
  { key: 'files', round: 'read-files' },
] as const satisfies readonly { key: string; round: string }[]

// 번들에 그 회차가 있어야 열린 레슨이다. 승인 전인 회차는 배포 번들에서 빠진다.
export const isOpen = (lesson: (typeof PATH)[number], openRounds: readonly string[]) => openRounds.includes(lesson.round)
