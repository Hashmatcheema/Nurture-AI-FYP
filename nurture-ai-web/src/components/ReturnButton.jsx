import { useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";

const ReturnButton = () => {
  const navigate = useNavigate();

  return (
    <button
      className="btn btn-primary return-button"
      onClick={() => navigate("/welcome")}
    >
      <ArrowLeftIcon className="h-5 w-5 mr-2" />
      Return to Hub
    </button>
  );
};

export default ReturnButton;