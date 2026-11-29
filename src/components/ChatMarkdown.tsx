import { Fragment } from 'react';
import { parseChatMarkdown } from '../utils/chatWorkspace';

interface ChatMarkdownProps {
  content: string;
  invert?: boolean;
}

function renderInline(text: string, invert?: boolean) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong
          key={idx}
          className={`font-semibold ${invert ? 'text-white' : 'text-[#0B3D24]'}`}
        >
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={idx}
          className={`px-1.5 py-0.5 rounded font-mono text-[12px] tabular-nums ${
            invert ? 'bg-white/15 text-white' : 'bg-[#F4FAF6] text-[#0B3D24] border border-[#DCEEE3]'
          }`}
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={idx}>{token}</Fragment>;
  });
}

export function ChatMarkdown({ content, invert = false }: ChatMarkdownProps) {
  const blocks = parseChatMarkdown(content);

  if (blocks.length === 0) {
    return <span>{content}</span>;
  }

  return (
    <div className="space-y-2.5 text-sm leading-relaxed">
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          return (
            <h4
              key={index}
              className={`font-display font-bold tracking-tight ${
                block.level === 2 ? 'text-base' : 'text-sm'
              } ${invert ? 'text-white' : 'text-[#111814]'}`}
            >
              {renderInline(block.text, invert)}
            </h4>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul key={index} className="list-disc pl-5 space-y-1">
              {block.items.map((item, idx) => (
                <li key={idx}>{renderInline(item, invert)}</li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={index} className="list-decimal pl-5 space-y-1">
              {block.items.map((item, idx) => (
                <li key={idx}>{renderInline(item, invert)}</li>
              ))}
            </ol>
          );
        }

        if (block.type === 'table') {
          return (
            <div
              key={index}
              className="overflow-x-auto rounded-lg border border-neutral-200 bg-white my-1.5"
            >
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F4FAF6] border-b border-neutral-200">
                    {block.headers.map((header, hIdx) => (
                      <th
                        key={hIdx}
                        className="px-2.5 py-2 font-semibold text-[#0B3D24] whitespace-nowrap"
                      >
                        {renderInline(header, false)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-neutral-50/70">
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className="px-2.5 py-1.5 text-[#111814] tabular-nums"
                        >
                          {renderInline(cell, false)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return <p key={index}>{renderInline(block.text, invert)}</p>;
      })}
    </div>
  );
}
