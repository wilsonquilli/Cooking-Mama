function PageHeader({ title, children }) {
  return (
    <header className="page-header">
      <title>{`${title} | Cooking Mama`}</title>
      <h1>{title}</h1>
      {children}
    </header>
  );
}

export default PageHeader;
