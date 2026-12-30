// 테스트 파일인지 이름으로 안다. 이름은 언어마다 도구가 정한다: go test, ts-runner, pytest.
// 코드 칸에 테스트 파일이 있으면 실행이 테스트를 돌린다 (LiveCode).
export const isTestFile = (name: string): boolean => /(_test\.go|\.test\.ts)$|^test_.*\.py$/.test(name)
