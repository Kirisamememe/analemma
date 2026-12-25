import { afterEach, describe, expect, test } from "bun:test";

import { createBodyMount } from "../create-body-mount";

import type {
  BodyEditorOptions,
  BodyImageMap,
} from "@/features/articles/editor/logic/body-editor";
import type { ArticleFields } from "@/features/articles/logic/article-content";
import type { ContentSource } from "@/features/articles/saving/create-article-session";
import { BODY_IMAGE_STATES } from "@/testing/body-editor/body-image-states";

afterEach(() => {
  document.body.replaceChildren();
});

const FIELDS: ArticleFields = {
  slug: "winter-morning",
  title: "冬の朝",
  datetime: null,
  coverImageId: null,
  summary: "",
};

const HEADING = /^# (.*)$/mv;

const IMAGE_ID = "019B0000-0000-7000-8000-000000000001";

const IMAGE = {
  status: "published" as const,
  alt: "霜の降りた屋根",
  deliveryImages: [{ width: 1280, height: 853, url: "/media/a/1280.avif" }],
};

const DRAWN = {
  src: "/media/a/1280.avif",
  width: 1280,
  height: 853,
  alt: "霜の降りた屋根",
};

const unused = (): void => undefined;

const createFakeEditor = ({
  doc,
  onChange,
  coveredBottom,
  images,
  onMissingImage,
}: BodyEditorOptions) => {
  const drawn = [images];
  const inserted: (readonly [id: string, caption: string])[] = [];
  let text = doc;
  const saved: string[] = [];
  const wrapping: boolean[] = [];
  const quoted: string[] = [];
  const state = { destroyed: false, selection: "", focused: 0 };
  const undone: string[] = [];
  const redone: string[] = [];

  const write = (next: string): void => {
    undone.push(text);
    redone.length = 0;
    text = next;
    onChange();
  };

  const travel = (from: string[], to: string[]): void => {
    const previous = from.pop();

    if (previous === undefined) return;

    to.push(text);
    text = previous;
    onChange();
  };

  return {
    saved,
    wrapping,
    quoted,
    state,
    write,
    coveredBottom,
    drawn,
    inserted,
    onMissingImage,
    editor: {
      source: document.createElement("div"),
      wysiwyg: document.createElement("div"),
      value: () => text,
      length: () => text.length,
      isChanged: () => text !== doc,
      moveTo: unused,
      setSourceWrapping: (isWrapping: boolean) => {
        wrapping.push(isWrapping);
      },
      markSaved: (body: string) => {
        saved.push(body);
      },
      setImages: (next: BodyImageMap) => {
        drawn.push(next);
      },
      toggleFormat: unused,
      toggleQuote: () => {
        quoted.push(text);
      },
      toggleList: unused,
      setHeading: unused,
      insertBlock: unused,
      insertImage: (id: string, caption: string) => {
        inserted.push([id, caption]);
      },
      insertLink: unused,
      focus: () => {
        state.focused += 1;
      },
      selectedText: () => state.selection,
      undo: () => {
        travel(undone, redone);
      },
      redo: () => {
        travel(redone, undone);
      },
      canUndo: () => undone.length > 0,
      canRedo: () => redone.length > 0,
      firstHeading: () => HEADING.exec(text)?.[1] ?? null,
      setFirstHeading: (title: string) => {
        write(
          HEADING.test(text)
            ? text.replace(HEADING, `# ${title}`)
            : `# ${title}\n\n${text}`,
        );
      },
      destroy: () => {
        state.destroyed = true;
      },
    },
  };
};

const setUp = (doc = "# 冬の朝\n\n書き始め") => {
  const opened: ReturnType<typeof createFakeEditor>[] = [];
  const titles: string[] = [];
  const connected: ContentSource[] = [];
  const counts = { touched: 0, disconnected: 0 };
  const loads: (readonly string[])[] = [];

  const mount = createBodyMount({
    doc,
    imageStates: BODY_IMAGE_STATES,
    loadImages: (ids) => {
      loads.push(ids);

      return Promise.resolve(
        ids.map((id) => ({ ...IMAGE, id: id.toLowerCase() })),
      );
    },
    open: (options) => {
      const fake = createFakeEditor(options);
      opened.push(fake);

      return fake.editor;
    },
    session: {
      touch: () => {
        counts.touched += 1;
      },
      connect: (source) => {
        connected.push(source);

        return () => {
          counts.disconnected += 1;
        };
      },
    },
    fields: {
      read: () => FIELDS,
      writeTitle: (title) => {
        titles.push(title);
      },
    },
  });

  const source = document.createElement("section");
  const wysiwyg = document.createElement("section");
  document.body.append(source, wysiwyg);

  const attach = () => [mount.source(source), mount.wysiwyg(wysiwyg)] as const;

  return {
    mount,
    opened,
    titles,
    connected,
    counts,
    loads,
    source,
    wysiwyg,
    attach,
  };
};

const detach = (cleanups: readonly ((() => void) | undefined)[]): void => {
  for (const cleanup of cleanups) cleanup?.();
};

describe("createBodyMount", () => {
  test("最初に付いた場所でエディタを1つだけ開き、2つのエディタをそれぞれの場所に置く", () => {
    const { opened, source, wysiwyg, attach, connected } = setUp();

    attach();

    expect(opened).toHaveLength(1);
    expect(source.firstChild).toBe(opened[0]?.editor.source ?? null);
    expect(wysiwyg.firstChild).toBe(opened[0]?.editor.wysiwyg ?? null);
    expect(connected).toHaveLength(1);
  });

  test("本文を変えると、保存を待たせ、最初の H1 が変わったときだけタイトルの欄に写す", () => {
    const { opened, titles, counts, attach } = setUp();

    attach();
    opened[0]?.write("# 冬の朝\n\n書き足した");
    opened[0]?.write("# 冬の夜\n\n書き足した");

    expect(counts.touched).toBe(2);
    expect(titles).toEqual(["冬の夜"]);
  });

  test("タイトルの欄から書いた H1 を、欄に書き戻さない", () => {
    const { mount, opened, titles, counts, attach } = setUp();

    attach();
    mount.setTitle("冬の昼 ");

    expect(opened[0]?.editor.value()).toBe("# 冬の昼 \n\n書き始め");
    expect(counts.touched).toBe(1);
    expect(titles).toEqual([]);
  });

  test("保存では欄の値と今の本文を読み、保存できた本文をエディタに知らせる", () => {
    const { opened, connected, attach } = setUp();

    attach();
    opened[0]?.write("# 冬の朝\n\n書き足した");

    const content = connected[0]?.read();

    expect(content).toEqual({
      slug: "winter-morning",
      title: "冬の朝",
      datetime: null,
      coverImageId: null,
      summary: null,
      body: "# 冬の朝\n\n書き足した",
    });

    if (content) connected[0]?.onSaved(content);

    expect(opened[0]?.saved).toEqual(["# 冬の朝\n\n書き足した"]);
  });

  test("片方の場所から外しても、エディタを開いたままにする", () => {
    const { opened, counts, attach } = setUp();

    const [sourceCleanup] = attach();
    sourceCleanup?.();

    expect(opened[0]?.state.destroyed).toBe(false);
    expect(counts.disconnected).toBe(0);
  });

  test("両方の場所から外すと、作業から外して片付け、後の保存では最後の本文を読む", () => {
    const { opened, connected, counts, attach } = setUp();

    const cleanups = attach();
    opened[0]?.write("# 冬の朝\n\n閉じる前");
    detach(cleanups);

    expect(counts.disconnected).toBe(1);
    expect(opened[0]?.state.destroyed).toBe(true);
    expect(connected[0]?.read().body).toBe("# 冬の朝\n\n閉じる前");
  });

  test("本文の長さが変わったときだけ、長さを知らせる", () => {
    const { mount, opened, attach } = setUp("# 冬");
    const lengths: number[] = [];

    const unsubscribe = mount.length.subscribe(() => {
      lengths.push(mount.length.get());
    });

    expect(mount.length.get()).toBe(3);

    attach();
    opened[0]?.write("# 冬の朝");
    opened[0]?.write("# 冬の夜");
    unsubscribe();
    opened[0]?.write("# 冬");

    expect(lengths).toEqual([5]);
    expect(mount.length.get()).toBe(3);
  });

  test("折り返しの切り替えをエディタに伝えて知らせ、開き直したときも保つ", () => {
    const { mount, opened, attach } = setUp();
    const changes: boolean[] = [];

    mount.sourceWrapping.subscribe(() => {
      changes.push(mount.sourceWrapping.get());
    });

    const cleanups = attach();

    expect(mount.sourceWrapping.get()).toBe(true);
    expect(opened[0]?.wrapping).toEqual([true]);

    mount.setSourceWrapping(false);
    detach(cleanups);
    attach();

    expect(changes).toEqual([false]);
    expect(mount.sourceWrapping.get()).toBe(false);
    expect(opened[0]?.wrapping).toEqual([true, false]);
    expect(opened[1]?.wrapping).toEqual([false]);
  });

  test("下の端に重ねた要素を、本文を覆う要素としてエディタに渡す", () => {
    const { mount, opened, attach } = setUp();

    attach();

    expect(opened[0]?.coveredBottom()).toBeNull();

    const stats = document.createElement("div");
    mount.bottomCover(stats);

    expect(opened[0]?.coveredBottom()).toBe(stats);

    mount.bottomCover(null);

    expect(opened[0]?.coveredBottom()).toBeNull();
  });

  test("外した後にまた付けると、最後の本文でエディタを開き直す", () => {
    const { opened, attach } = setUp();

    const cleanups = attach();
    opened[0]?.write("# 冬の朝\n\n開き直す前");
    detach(cleanups);
    attach();

    expect(opened).toHaveLength(2);
    expect(opened[1]?.editor.value()).toBe("# 冬の朝\n\n開き直す前");
  });

  test("本文を変えると取り消せるようになり、取り消すとやり直せるようになる", () => {
    const { mount, opened, attach } = setUp();
    const history = () => [mount.canUndo.get(), mount.canRedo.get()];

    attach();

    expect(history()).toEqual([false, false]);

    opened[0]?.write("# 冬の朝\n\n書き足した");

    expect(history()).toEqual([true, false]);

    mount.format((editor) => {
      editor.undo();
    });

    expect(opened[0]?.editor.value()).toBe("# 冬の朝\n\n書き始め");
    expect(history()).toEqual([false, true]);
  });

  test("閉じたエディタと、開き直したエディタは、前のエディタの変更を取り消せない", () => {
    const { mount, opened, attach } = setUp();
    const history = () => [mount.canUndo.get(), mount.canRedo.get()];

    const cleanups = attach();
    opened[0]?.write("# 冬の朝\n\n開き直す前");
    opened[0]?.write("# 冬の朝\n\n開き直す前に書き足した");
    mount.format((editor) => {
      editor.undo();
    });

    expect(history()).toEqual([true, true]);

    detach(cleanups);

    expect(history()).toEqual([false, false]);

    attach();

    expect(history()).toEqual([false, false]);
  });

  test("フォーカスは、開いているエディタに移し、エディタが無ければ何もしない", () => {
    const { mount, opened, attach } = setUp();

    mount.focus();

    const cleanups = attach();
    mount.focus();
    detach(cleanups);
    mount.focus();

    expect(opened.map(({ state }) => state.focused)).toEqual([1]);
  });

  test("書式の操作と選んでいる文字は、開いているエディタに頼み、エディタが無ければ何もしない", () => {
    const { mount, opened, attach } = setUp();

    mount.format((editor) => {
      editor.toggleQuote();
    });

    expect(mount.selectedText()).toBe("");

    const cleanups = attach();
    const fake = opened[0];

    if (fake) fake.state.selection = "冬の朝";

    mount.format((editor) => {
      editor.toggleQuote();
    });

    expect(fake?.quoted).toEqual(["# 冬の朝\n\n書き始め"]);
    expect(mount.selectedText()).toBe("冬の朝");

    detach(cleanups);
    mount.format((editor) => {
      editor.toggleQuote();
    });

    expect(fake?.quoted).toHaveLength(1);
    expect(mount.selectedText()).toBe("");
  });
});

describe("本文の画像", () => {
  test("エディタが一覧に無いと知らせた ID の画像を読み、読めたらエディタの一覧を差し替える", async () => {
    const { attach, opened, loads } = setUp();

    attach();
    opened[0]?.onMissingImage(IMAGE_ID);
    opened[0]?.onMissingImage(IMAGE_ID);
    await Bun.sleep(0);

    expect(loads).toEqual([[IMAGE_ID]]);
    expect(opened[0]?.drawn).toEqual([new Map(), new Map([[IMAGE_ID, DRAWN]])]);
  });

  test("閉じて開き直したエディタには、読んである画像を最初から渡す", async () => {
    const { attach, opened, loads } = setUp();

    const first = attach();

    opened[0]?.onMissingImage(IMAGE_ID);
    await Bun.sleep(0);
    detach(first);
    attach();

    expect(opened[1]?.drawn).toEqual([new Map([[IMAGE_ID, DRAWN]])]);
    expect(loads).toHaveLength(1);
  });

  test("選んだ画像は、読み直さずに一覧に足してから、キャプションを添えて差し込む", async () => {
    const { attach, opened, loads, mount } = setUp();

    attach();
    mount.insertImage({ ...IMAGE, id: IMAGE_ID.toLowerCase() }, "屋根の霜");
    opened[0]?.onMissingImage(IMAGE_ID.toLowerCase());
    await Bun.sleep(0);

    expect(opened[0]?.inserted).toEqual([[IMAGE_ID.toLowerCase(), "屋根の霜"]]);
    expect(opened[0]?.drawn.at(-1)).toEqual(
      new Map([[IMAGE_ID.toLowerCase(), DRAWN]]),
    );
    expect(loads).toEqual([]);
  });
});
