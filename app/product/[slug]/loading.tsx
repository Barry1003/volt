export default function ProductLoading() {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pb-20 pt-4 md:px-8 md:pt-8">
      <div className="flex flex-col gap-8 lg:flex-row lg:gap-12">
        <div className="skeleton aspect-square w-full rounded-[24px] lg:w-[55%]" />
        <div className="flex flex-1 flex-col gap-4">
          <div className="skeleton h-4 w-20 rounded" />
          <div className="skeleton h-8 w-3/4 rounded" />
          <div className="skeleton h-5 w-1/2 rounded" />
          <div className="skeleton mt-4 h-10 w-40 rounded" />
          <div className="skeleton mt-2 h-12 w-full rounded-[10px]" />
        </div>
      </div>
    </div>
  );
}
