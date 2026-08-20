const fs = require('fs');
const file = 'src/components/layout/AppSidebar.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(
  /{role === 'merchant' && <ProfileModal \/>}/g,
  `{role === 'merchant' && (
            <>
              <button onClick={() => setIsProfileOpen(true)} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                پروفایل من
              </button>
              <ProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} merchantKey="M145" />
            </>
          )}`
);

fs.writeFileSync(file, content);
