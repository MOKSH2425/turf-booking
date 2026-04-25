import StarRating from './StarRating';

const ReviewCard = ({ review }) => {
  const date = new Date(review.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });

  return (
    <div className="bg-white border rounded-xl p-4 shadow-sm">
      <div className="flex items-start justify-between mb-2">
        <div>
          <p className="font-semibold text-gray-800 text-sm">{review.customer?.name}</p>
          <p className="text-xs text-gray-400">{date}</p>
        </div>
        <StarRating value={review.rating} readonly size="sm" />
      </div>
      <p className="text-sm text-gray-600 leading-relaxed">{review.comment}</p>
    </div>
  );
};

export default ReviewCard;