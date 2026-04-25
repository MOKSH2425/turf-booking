const SearchFilter = ({ search, setSearch, sortBy, setSortBy, cities, cityFilter, setCityFilter, total }) => {
  return (
    <div className="bg-white rounded-2xl border shadow-sm p-4 mb-6">

      {/* Top row — search + result count */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between mb-3">
        <div className="relative w-full sm:w-96">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          <input
            type="text"
            placeholder="Search by turf name or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-lg leading-none"
            >
              ×
            </button>
          )}
        </div>
        <p className="text-sm text-gray-400 whitespace-nowrap">
          {total} turf{total !== 1 ? 's' : ''} found
        </p>
      </div>

      {/* Bottom row — city filter + sort */}
      <div className="flex flex-wrap gap-2 items-center">

        {/* City Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCityFilter('')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
              cityFilter === ''
                ? 'bg-green-600 text-white border-green-600'
                : 'text-gray-600 border-gray-200 hover:border-green-400'
            }`}
          >
            All Cities
          </button>
          {cities.map(city => (
            <button
              key={city}
              onClick={() => setCityFilter(city)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                cityFilter === city
                  ? 'bg-green-600 text-white border-green-600'
                  : 'text-gray-600 border-gray-200 hover:border-green-400'
              }`}
            >
              📍 {city}
            </button>
          ))}
        </div>

        {/* Sort Dropdown */}
        <div className="ml-auto">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-600 focus:outline-none focus:ring-2 focus:ring-green-400 bg-white"
          >
            <option value="default">Sort: Default</option>
            <option value="price_asc">Price: Low → High</option>
            <option value="price_desc">Price: High → Low</option>
            <option value="name_asc">Name: A → Z</option>
          </select>
        </div>
      </div>
    </div>
  );
};

export default SearchFilter;