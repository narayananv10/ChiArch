const SearchIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path
      fill="currentColor"
      d="M10 4a6 6 0 1 0 3.47 10.89l4.82 4.82 1.41-1.41-4.82-4.82A6 6 0 0 0 10 4Zm0 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z"
    />
  </svg>
);

const LocateIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path
      fill="currentColor"
      d="M11 2v2.07A8 8 0 0 0 4.07 11H2v2h2.07A8 8 0 0 0 11 19.93V22h2v-2.07A8 8 0 0 0 19.93 13H22v-2h-2.07A8 8 0 0 0 13 4.07V2h-2Zm1 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12Zm0 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"
    />
  </svg>
);

export default function SearchBar({ value, onChange, onSubmit, onLocate, loading }) {
  return (
    <div className="search">
      <form
        className="search-field"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <SearchIcon />
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Cross streets, e.g. Milwaukee & Damen"
          aria-label="Cross streets or place"
          enterKeyHint="search"
          autoComplete="off"
          disabled={loading}
        />
        <button type="submit" className="btn btn-ghost" disabled={loading || !value.trim()}>
          Search
        </button>
      </form>
      <button type="button" className="btn btn-primary btn-locate" onClick={onLocate} disabled={loading}>
        <LocateIcon />
        {loading ? 'Finding buildings…' : 'Use my location'}
      </button>
    </div>
  );
}
