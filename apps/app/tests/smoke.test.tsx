import { render, screen } from '@testing-library/react';
import { App } from '../src/App';

describe('App smoke test', () => {
  it('renders ZOLA app shell', async () => {
    render(<App />);
    expect(await screen.findByText(/ZOLA|Today/i)).toBeInTheDocument();
  });
});
