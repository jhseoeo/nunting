// 코드의 문법 색. 읽기 화면(shiki, highlight.ts)과 편집기(CodeMirror, editorTheme.ts)가 같은 값을 쓴다:
// 한 레슨 안에서 코드마다 색이 다르면 라이브러리를 이어 붙인 화면처럼 보인다.
// 도장의 빨강은 배우는 사람이 찍은 곳에만 쓰므로 문법에는 쓰지 않는다. word와 text는 globals.css의 --c-code-*와 같다.
export const SYNTAX = {
  ink: '#14161b',
  word: '#0b4aa3', // 키워드, 타입
  text: '#744600', // 문자열, 숫자, 상수
  quiet: '#4c5566', // 연산자, 주석
} as const
