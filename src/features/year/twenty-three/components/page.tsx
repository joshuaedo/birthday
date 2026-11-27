import { FrostedFolderLookbook } from '@/components/ui/frosted-folder-lookbook';
import { lookbook } from '../lib/db';

const Page23 = () => {
  return (
    <main>
      {/* One screen: the general header sits over the top of it, the general footer follows. */}
      <FrostedFolderLookbook
        title='Year 23'
        subtitle='The 2026 lookbook'
        line='January to November'
        footer='Handle with care'
        wordmark='23'
        sheets={lookbook}
        topInset={0.12}
      />
    </main>
  );
};

export default Page23;
