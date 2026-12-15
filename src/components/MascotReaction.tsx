import { Art } from '../art/Art';
import './celebration.css';

export function MascotReaction({ reaction = 'idle' }: { reaction?: 'idle' | 'cheer' | 'comfort' }) {
  return <Art id="ui/sprout" className={`mascot-reaction mascot-${reaction}`} decorative />;
}
