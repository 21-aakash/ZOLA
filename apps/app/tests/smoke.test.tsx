import { render, screen } from '@testing-library/react';
import { App } from '../src/App';

describe('App smoke test', () => {
  it('renders Zencalorie app shell', async () => {
    render(<App />);
    expect(await screen.findByText(/Zencalorie|Today/i)).toBeInTheDocument();
  });
});
