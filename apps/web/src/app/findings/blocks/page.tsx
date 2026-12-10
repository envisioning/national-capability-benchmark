import type { Metadata } from 'next'
import Link from 'next/link'
import { Headline, PageTitle } from '@/components/ui'
import { PostBlockSpecimens } from '@/components/posts/PostBlockSpecimens'
import { loadPosts } from '@/lib/data'
import { decisionHref } from '@/lib/links'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'How a finding is drawn, NCB',
  description: 'Every block a post is made of, drawn with real data from a published post.',
}

/**
 * The specimen of the post blocks: every block a post can hold, drawn from a
 * real published post, with the question it answers, the fields it reads and
 * the rule for when it appears. A block that is not on this page is not part
 * of the vocabulary. See D197.
 */

export default async function PostBlocksPage() {
  const posts = await loadPosts()
  return (
    <div>
      <PageTitle>How a finding is drawn</PageTitle>
      <Headline>
        A post is made of a few blocks, and each one answers one question a reader asks. Every block here is drawn
        from a published post. The rules are{' '}
        <Link href={decisionHref('D197')} className="underline underline-offset-4">
          D197
        </Link>
        ,{' '}
        <Link href={decisionHref('D198')} className="underline underline-offset-4">
          D198
        </Link>
        ,{' '}
        <Link href={decisionHref('D199')} className="underline underline-offset-4">
          D199
        </Link>
        ,{' '}
        <Link href={decisionHref('D200')} className="underline underline-offset-4">
          D200
        </Link>{' '}
        and{' '}
        <Link href={decisionHref('D201')} className="underline underline-offset-4">
          D201
        </Link>
        .
      </Headline>
      <PostBlockSpecimens posts={posts} />
    </div>
  )
}
