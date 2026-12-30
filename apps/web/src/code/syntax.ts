// 코드의 문법 색. 읽기 화면(shiki, highlight.ts)과 편집기(CodeMirror, editorTheme.ts)가 같은 값을 쓴다:
// 한 레슨 안에서 코드마다 색이 다르면 라이브러리를 이어 붙인 화면처럼 보인다.
// 포인트 색은 배우는 사람이 고른 곳에만 쓰므로 문법에는 쓰지 않는다. word와 text는 globals.css의 --c-code-*와 같다.
export const SYNTAX = {
  ink: '#efeeeb',
  word: '#a3b8cf', // 키워드, 타입
  text: '#d0bd98', // 문자열, 숫자, 상수
  quiet: '#a6a5a2', // 연산자, 주석
} as const
