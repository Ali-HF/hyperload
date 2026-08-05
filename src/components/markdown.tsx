import ReactMarkdown from "react-markdown";

const components = {
  h1: ({ children }: { children?: React.ReactNode }) => (
    <h1 className="mb-2 mt-6 text-lg font-semibold tracking-tight text-stone-900 first:mt-0">{children}</h1>
  ),
  h2: ({ children }: { children?: React.ReactNode }) => (
    <h2 className="mb-2 mt-5 text-base font-semibold tracking-tight text-stone-900 first:mt-0">{children}</h2>
  ),
  h3: ({ children }: { children?: React.ReactNode }) => (
    <h3 className="mb-1.5 mt-4 text-sm font-semibold text-stone-900 first:mt-0">{children}</h3>
  ),
  p: ({ children }: { children?: React.ReactNode }) => (
    <p className="my-2.5 text-sm leading-6 text-stone-600">{children}</p>
  ),
  ul: ({ children }: { children?: React.ReactNode }) => (
    <ul className="my-2.5 list-disc space-y-1 pl-5 text-sm leading-6 text-stone-600">{children}</ul>
  ),
  ol: ({ children }: { children?: React.ReactNode }) => (
    <ol className="my-2.5 list-decimal space-y-1 pl-5 text-sm leading-6 text-stone-600">{children}</ol>
  ),
  li: ({ children }: { children?: React.ReactNode }) => <li>{children}</li>,
  strong: ({ children }: { children?: React.ReactNode }) => (
    <strong className="font-semibold text-stone-900">{children}</strong>
  ),
  em: ({ children }: { children?: React.ReactNode }) => <em className="italic">{children}</em>,
  code: ({ children }: { children?: React.ReactNode }) => (
    <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[12px] text-stone-800">{children}</code>
  ),
  pre: ({ children }: { children?: React.ReactNode }) => (
    <pre className="my-3 overflow-x-auto rounded-lg border border-stone-200 bg-stone-50 p-3 font-mono text-[12px] leading-5 text-stone-800">
      {children}
    </pre>
  ),
  blockquote: ({ children }: { children?: React.ReactNode }) => (
    <blockquote className="my-3 border-l-2 border-teal-600 pl-3 text-sm italic text-stone-500">{children}</blockquote>
  ),
  table: ({ children }: { children?: React.ReactNode }) => (
    <div className="my-3 overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">{children}</table>
    </div>
  ),
  th: ({ children }: { children?: React.ReactNode }) => (
    <th className="border-b border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700">{children}</th>
  ),
  td: ({ children }: { children?: React.ReactNode }) => (
    <td className="border-b border-stone-100 px-2.5 py-1.5 text-stone-600">{children}</td>
  ),
};

export function Markdown({ content }: { content: string }) {
  return <div className="markdown-body"><ReactMarkdown components={components}>{content}</ReactMarkdown></div>;
}
