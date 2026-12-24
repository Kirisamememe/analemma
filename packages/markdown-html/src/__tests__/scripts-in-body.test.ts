import { expect, test } from "bun:test";

import { createMarkdown } from "../create-markdown";
import { toHtml } from "../to-html";

const { parse, render } = createMarkdown();

const ATTACKS = [
  ["<script>alert(1)</script>", ""],
  ['<img src="x" onerror="alert(1)">', '<img src="x">'],
  ['<svg onload="alert(1)"><script>alert(1)</script></svg>', "<p></p>"],
  ['<iframe srcdoc="<script>alert(1)</script>"></iframe>', ""],
  [
    '<details open ontoggle="alert(1)">中</details>',
    "<details open>中</details>",
  ],
  ['<p style="background:url(javascript:alert(1))">中</p>', "<p>中</p>"],
  ["[外](javascript:alert(1))", "<p><a>外</a></p>"],
  ['<a href="JaVaScRiPt:alert(1)">外</a>', "<p><a>外</a></p>"],
  ['<a href="java&#10;script:alert(1)">外</a>', "<p><a>外</a></p>"],
  [
    '![絵" onerror="alert(1)](x)',
    '<p><img src="x" alt="絵&#x22; onerror=&#x22;alert(1)"></p>',
  ],
  [
    '```"onload=alert(1)\nx\n```',
    '<pre data-language="&#x22;onload=alert(1)"><code class="language-&#x22;onload=alert(1)">x\n</code></pre>',
  ],
  [
    '<noscript><p title="</noscript><img src=x onerror=alert(1)>"></noscript>',
    '<p></p><p title="</noscript><img src=x onerror=alert(1)>"></p>',
  ],
  [
    '<svg></p><style><a id="</style><img src=x onerror=alert(1)>">',
    '<p></p><img src="x">"><p></p>',
  ],
] as const;

test.each(ATTACKS)(
  "%j の script を、動かない HTML にすること",
  (source, html) => {
    expect(toHtml(render(parse(source)).tree)).toBe(html);
  },
);
