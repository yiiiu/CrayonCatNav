import Link from "next/link";
import { Card, Chip } from "@/components/ui";
import { cardTags, splitName } from "@/lib/resource/display";
import { ResourceLogo } from "./ResourceLogo";
import styles from "./resource.module.css";

/** 卡片需要的最少字段（列表页传完整记录，推荐结果传精简对象）。 */
export type ResourceCardView = {
  slug: string;
  name: string;
  summary: string;
  websiteUrl: string | null;
  githubUrl: string | null;
  iconUrl?: string | null;
  category: { slug: string; name: string };
  tags: { tag: { id: string; name: string } }[];
};

/**
 * 资源卡片：标题链接用 ::after 铺满整卡（点卡片任意处进详情页），
 * 官网 / GitHub 是独立外链、层级更高，点它们直接新标签打开，不嵌套链接。
 */
export function ResourceCard({ r, hideCategory = false }: { r: ResourceCardView; /** 已按分类筛选时不再重复显示分类 */ hideCategory?: boolean }) {
  const { title } = splitName(r.name);
  const tags = cardTags(
    r.tags.map(({ tag }) => tag),
    r.category.name,
    3,
  );
  return (
    <Card interactive className={styles.cardLink}>
        <div className={styles.cardTop}>
          <ResourceLogo name={title} accentKey={r.category.slug + r.slug} iconUrl={r.iconUrl} githubUrl={r.githubUrl} websiteUrl={r.websiteUrl} />
          <Link href={`/resources/${r.slug}`} className={styles.cardTitle} title={title === r.name ? undefined : r.name}>
            {title}
          </Link>
        </div>
        <p className={styles.cardSummary}>{r.summary}</p>
        <div className={styles.tags}>
          {!hideCategory && (
            <Chip flat cat>
              {r.category.name}
            </Chip>
          )}
          {tags.map((tag) => (
            <Chip flat key={tag.id}>
              {tag.name}
            </Chip>
          ))}
        </div>
        {(r.websiteUrl || r.githubUrl) && (
          <div className={styles.linkline}>
            {r.websiteUrl && (
              <a href={r.websiteUrl} target="_blank" rel="noopener noreferrer" aria-label={`${r.name} 官网（新标签页打开）`}>
                官网 ↗
              </a>
            )}
            {r.githubUrl && (
              <a href={r.githubUrl} target="_blank" rel="noopener noreferrer" aria-label={`${r.name} GitHub（新标签页打开）`}>
                GitHub ↗
              </a>
            )}
          </div>
        )}
    </Card>
  );
}
