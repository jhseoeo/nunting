import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { LineRef, linePlace } from '@/learn/lines'

// 코드 조각은 자동 번역에서 뺀다. #L6이나 #store.go:L6으로 가는 링크는 옆 코드의 그 줄을 밝힌다.
// 짧은 코드는 줄 끝에서 쪼개지 않는다(globals.css의 data-short). `age := 20`이 두 줄로 갈리면 어디까지가 코드인지 안 보인다.
const SHORT = 28
const components: Components = {
  code: ({ node: _node, ...props }) => <code translate="no" data-short={(typeof props.children === 'string' && props.children.length <= SHORT) || undefined} {...props} />,
  pre: ({ node: _node, ...props }) => <pre translate="no" {...props} />,
  a: ({ node: _node, ...props }) => {
    const place = linePlace(props.href)
    return place ? <LineRef place={place}>{props.children}</LineRef> : <a {...props} />
  },
}

// 지문·해설 Markdown. 서버와 클라이언트 양쪽에서 쓴다 (훅 없음). 원시 HTML은 그리지 않는다 (react-markdown 기본).
export function Markdown({ source }: { source: string }) {
  return (
    <div className="markdown">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {source}
      </ReactMarkdown>
    </div>
  )
}

// 버튼 안에 넣는 한 줄짜리 글. 버튼에는 문단이나 목록을 넣을 수 없어서 코드와 강조만 남기고 나머지는 글자로 푼다.
export function InlineMarkdown({ source }: { source: string }) {
  return (
    <span className="markdown">
      <ReactMarkdown allowedElements={['code', 'strong', 'em']} unwrapDisallowed components={components}>
        {source}
      </ReactMarkdown>
    </span>
  )
}
