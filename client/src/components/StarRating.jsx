const StarRating = ({ value, onChange, readonly = false, size = 'md' }) => {
  const sizes = { sm: 'text-base', md: 'text-2xl', lg: 'text-3xl' };

  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => onChange && onChange(star)}
          className={`
            ${sizes[size]} transition-transform
            ${readonly ? 'cursor-default' : 'cursor-pointer hover:scale-125'}
            ${star <= value ? 'text-yellow-400' : 'text-gray-200'}
          `}
        >
          ★
        </button>
      ))}
    </div>
  );
};

export default StarRating;