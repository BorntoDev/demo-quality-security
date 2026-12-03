// TRAINING FIXTURE ONLY (see rms-rules.ts)
/* eslint-disable */
export function Description({ html, text }: { html: string; text: string }) {
  // ruleid: rms-react-dangerously-set-inner-html
  const unsafe = <p dangerouslySetInnerHTML={{ __html: html }} />;
  // ok: rms-react-dangerously-set-inner-html
  const safe = <p>{text}</p>;
  return <div>{unsafe}{safe}</div>;
}
