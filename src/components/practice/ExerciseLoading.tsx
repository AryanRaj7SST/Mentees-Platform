export function ExerciseLoading() {
  return (
    <div role="status" className="student-ui flex h-dvh flex-col bg-white">
      <span className="sr-only">Opening exercise…</span>
      <div className="flex h-14 items-center justify-between border-b px-4">
        <div className="h-4 w-20 rounded bg-blue-100" />
        <div className="h-4 w-28 rounded bg-slate-100" />
      </div>
      <div className="flex flex-1 flex-col lg:flex-row">
        <div className="space-y-4 p-6 lg:w-[32%]">
          <div className="h-5 w-2/3 rounded bg-slate-200" />
          <div className="h-3 rounded bg-slate-100" />
          <div className="h-3 w-4/5 rounded bg-slate-100" />
        </div>
        <div className="flex-1 border-l border-slate-200 pt-9">
          <div className="h-8 bg-[#142943]" />
          <div className="h-1/2 w-3/5 bg-[#131f30]" />
          <div className="h-10 border-y border-slate-200" />
        </div>
      </div>
    </div>
  );
}
