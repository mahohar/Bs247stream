import { Link } from "react-router-dom";
import { ArrowUpRight, Clock } from "lucide-react";
import { Image } from "@/components/ui/image";

export default function PostCard({ post, featured = false }) {
  return (
    <Link
      to={`/blog/${post.slug}`}
      className={`group flex flex-col overflow-hidden rounded-2xl border border-stone-300 bg-white hover:border-stone-900 transition-colors ${
        featured ? "sm:col-span-2" : ""
      }`}
    >
      {post.cover_image && (
        <div className={`overflow-hidden bg-stone-100 ${featured ? "aspect-[16/7]" : "aspect-[16/9]"}`}>
          <Image
            src={post.cover_image}
            alt={post.title}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
          />
        </div>
      )}
      <div className="p-5 flex flex-col gap-2 flex-1">
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-stone-500">
          {post.tag && <span>{post.tag}</span>}
          {post.tag && post.read_minutes ? <span className="text-stone-300">·</span> : null}
          {post.read_minutes ? (
            <span className="inline-flex items-center gap-1 normal-case tracking-normal">
              <Clock className="w-3 h-3" /> {post.read_minutes} min
            </span>
          ) : null}
        </div>
        <h3 className={`font-semibold tracking-tight text-stone-900 ${featured ? "text-xl sm:text-2xl" : "text-lg"}`}>
          {post.title}
        </h3>
        {post.excerpt && <p className="text-sm leading-relaxed text-stone-600 line-clamp-3">{post.excerpt}</p>}
        <span className="mt-auto pt-3 inline-flex items-center gap-1 text-sm font-medium text-stone-900">
          Padho <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </span>
      </div>
    </Link>
  );
}