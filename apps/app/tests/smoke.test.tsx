import { render, screen } from '@testing-library/react';
import { App } from '../src/App';

describe('App smoke test', () => {
  it('renders Zencalorie login screen by default', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /zencalorie/i })).toBeInTheDocument();
  });
});
