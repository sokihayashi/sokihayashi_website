// 機材の立体の下ごしらえを、絵を描く糸とは別の糸で行う(objProc.ts)。
import { procObj, type Subj } from './objProc';
self.onmessage = (ev: MessageEvent) => {
  const { id, s, e, idx, carLn } = ev.data as { id: number; s: ArrayBuffer; e: ArrayBuffer | null; idx: number; carLn: boolean };
  try {
    const sb: Subj = procObj(s, e, idx, carLn);
    const tr: ArrayBuffer[] = [sb.p.buffer as ArrayBuffer, sb.n.buffer as ArrayBuffer, sb.order.buffer as ArrayBuffer];
    for (const a of [sb.e, sb.e2, sb.ea, sb.rk]) if (a) tr.push(a.buffer as ArrayBuffer);
    (self as unknown as Worker).postMessage({ id, sb }, tr);
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, err: String(err) });
  }
};
