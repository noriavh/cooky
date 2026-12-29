import { Link } from 'react-router-dom';
import AuthFrame from '@/components/layout/AuthFrame';
import { Button } from '@/components/ui/button';

const NotFound = () => (
  <AuthFrame title="Cette page n'existe pas">
    <Button asChild size="lg" className="w-full">
      <Link to="/recipes">Voir les recettes</Link>
    </Button>
  </AuthFrame>
);

export default NotFound;
