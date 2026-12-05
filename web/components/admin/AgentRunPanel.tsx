"use client";

import { useActionState, useState, useTransition } from "react";
import { Button, Card, Select } from "@/components/ui";
import type { ActionResult } from "@/lib/domain/result";
import styles from "./admin.module.css";
import a from "./agent.module.css";

type Action0 = (prev: ActionResult) => Promise<ActionResult>;
type Action1 = (prev: ActionResult, fd: FormData) => Promise<ActionResult>;

function Feedback({ state }: { state: ActionResult }) {
  if (!state.ok && (state.formError || state.fieldErrors)) {
    return <p className={`${styles.alert} ${a.msg}`} role="alert">{state.formError ?? Object.values(state.fieldErrors ?? {})[0]}</p>;
  }
  if (state.ok && state.message) return <p className={`${styles.ok} ${a.msg}`} role="status">{state.message}</p>;
  return null;
}

export type RunTargetOption = { id: string; name: string; total: number; collectable: boolean };

/** 采集操作：开始采集（可选目标分类）/ 测试连接 / 贴链接整理。采集可能持续数分钟，期间按钮保持禁用。 */
export function AgentRunPanel({
  run,
  test,
  link,
  running,
  targets,
  autoPickName,
  savedTarget,
  saveTarget,
}: {
  run: Action1;
  test: Action0;
  link: Action1;
  running: boolean;
  targets: RunTargetOption[];
  autoPickName: string | null;
  /** 已保存的固定目标（分类 id），"auto" 表示自动 */
  savedTarget: string;
  saveTarget: (target: string) => Promise<ActionResult>;
}) {
  const [target, setTarget] = useState(savedTarget);
  const [saveState, setSaveState] = useState<ActionResult>({ ok: true });
  const [saving, startSave] = useTransition();
  const onTarget = (v: string) => {
    const prev = target;
    setTarget(v);
    startSave(async () => {
      const r = await saveTarget(v);
      if (!r.ok) setTarget(prev); // 保存失败恢复原选择
      setSaveState(r);
    });
  };
  const [runState, runAction, runPending] = useActionState(run, { ok: true } as ActionResult);
  const [testState, testAction, testPending] = useActionState(test, { ok: true } as ActionResult);
  const [linkState, linkAction, linkPending] = useActionState(link, { ok: true } as ActionResult);
  const busy = runPending || linkPending || running;

  return (
    <>
      <Card>
        <h2 className={styles.cardTitle}>采集</h2>
        <p className={styles.hint}>为一个目标分类采集：只跑该分类开启的来源 → 去重 → 模型整理 → 检查链接 → 进候选箱。不会自动上架。目标分类选完即保存，定时采集也按它来；选「自动」则每次挑资源最少的分类。</p>
        <form id="agent-run" action={runAction} className={a.runTarget}>
          <label htmlFor="agent-target">目标分类</label>
          <Select
            id="agent-target"
            name="target"
            value={target}
            onValueChange={onTarget}
            disabled={saving}
            options={[
              { value: "auto", label: `自动：选资源最少的分类${autoPickName ? `（当前为「${autoPickName}」）` : "（暂无可选分类）"}` },
              ...targets.map((t) => ({
                value: t.id,
                label: t.name,
                hint: t.collectable ? `已上架+待审核 ${t.total}` : "未配置或无可用来源",
                disabled: !t.collectable,
              })),
            ]}
          />
          {saving ? <span className={styles.hint}>保存中…</span> : <Feedback state={saveState} />}
        </form>
        <div className={a.runBtns} style={{ marginTop: 12 }}>
          {/* 提交上方的「目标分类」表单 */}
          <Button type="submit" variant="primary" form="agent-run" disabled={busy}>
            {runPending ? (
              <>
                <span className={a.spin} aria-hidden="true" />
                正在启动…
              </>
            ) : running ? (
              <>
                <span className={a.spin} aria-hidden="true" />
                采集进行中…（可离开本页）
              </>
            ) : (
              "开始采集"
            )}
          </Button>
          <form action={testAction}>
            <Button type="submit" disabled={testPending}>
              {testPending ? (
                <>
                  <span className={a.spin} aria-hidden="true" />
                  测试中…
                </>
              ) : (
                "测试连接"
              )}
            </Button>
          </form>
        </div>
        {/* 采集已结束时不再显示「已开始采集」的提示 */}
        {(!runState.ok || running) && <Feedback state={runState} />}
        <Feedback state={testState} />
        <p className={styles.hint} style={{ marginTop: 10 }}>保存设置后再测试；测试只发一条「回复 ok」的消息。</p>
      </Card>
      <Card>
        <h2 className={styles.cardTitle}>贴一个链接让它整理</h2>
        <form action={linkAction} className={a.linkRow}>
          <label className="sr-only" htmlFor="agent-link">链接</label>
          <input id="agent-link" name="url" type="url" inputMode="url" placeholder="https://github.com/owner/repo 或产品官网" required maxLength={500} />
          <Button type="submit" disabled={busy}>
            {linkPending ? "整理中…" : "整理"}
          </Button>
        </form>
        <Feedback state={linkState} />
        <p className={styles.hint} style={{ marginTop: 10 }}>只抓公网 http(s) 页面（10 秒超时、限制大小、拒绝内网地址）；GitHub 仓库链接直接读仓库信息。</p>
      </Card>
    </>
  );
}
