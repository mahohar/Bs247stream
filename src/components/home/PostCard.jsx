import { Link } from "react-router-dom";
import { ArrowUpRight, Clock } from "lucide-react";
import { Image } from "@/components/ui/image";

export default function PostCard({ post, featured = false }) {
  return (
    <Link
      to={`/blog/${post.slug}`}
      className={`neon-card group flex flex-col overflow-hidden hover:-translate-y-0.5 ${
        featured ? "sm:col-span-2" : ""
      }`}
    >
      {post.cover_image && (
        <div className={`overflow-hidden bg-white/[0.03] ${featured ? "aspect-[16/7]" : "aspect-[16/9]"}`}>
          <Image
            src={post.cover_image}
            alt={post.title}
            className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-[1.03] group-hover:opacity-100"
          />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          {post.tag && <span className="text-primary">{post.tag}</span>}
          {post.tag && post.read_minutes ? <span className="text-white/20">·</span> : null}
          {post.read_minutes ? (
            <span className="inline-flex items-center gap-1 normal-case tracking-normal">
              <Clock className="h-3 w-3" /> {post.read_minutes} min
            </span>
          ) : null}
        </div>
        <h3 className={`font-semibold tracking-tight text-foreground ${featured ? "text-xl sm:text-2xl" : "text-lg"}`}>
          {post.title}
        </h3>
        {post.excerpt && <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{post.excerpt}</p>}
        <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-medium text-primary">
          Padho <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}