import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import JobBoardPage from '../page';

const requests = [
  {
    id: '1',
    clientId: 'c1',
    isPublic: false,
    description: 'Arreglar una canilla que pierde',
    trade: { id: 't1', name: 'Plomería' },
    client: { id: 'c1', firstName: 'Ana', lastName: 'Gómez', email: 'a@x.com' },
    createdAt: '2026-09-13T10:00:00.000Z',
  },
  {
    id: '2',
    clientId: 'c2',
    isPublic: false,
    description: 'Pintar el living completo',
    trade: { id: 't2', name: 'Pintura' },
    client: { id: 'c2', firstName: 'Bruno', lastName: 'Díaz', email: 'b@x.com' },
    createdAt: '2026-09-13T10:00:00.000Z',
  },
];

jest.mock('@/hooks/use-requests', () => ({
  useAvailableRequests: () => ({ data: requests, isLoading: false }),
  useExpressInterest: () => ({ mutateAsync: jest.fn(), isPending: false }),
  useRemoveInterest: () => ({ mutateAsync: jest.fn(), isPending: false }),
  useMyInterest: () => ({ data: { hasInterest: false }, isLoading: false }),
}));
jest.mock('@/hooks/use-professional-profile', () => ({
  useMyProfessionalProfile: () => ({ data: { notifyOnNewMatchingRequest: false } }),
  useUpdateProfessionalMatchNotification: () => ({ mutate: jest.fn(), isPending: false }),
}));
jest.mock('@/components/layout/protected-layout', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
jest.mock('next/navigation', () => ({
  usePathname: () => '/es/specialist/job-board',
}));
jest.mock('next-intl', () => ({
  useTranslations: (namespace: string) => (key: string) => {
    const text = [...namespace.split('.'), ...key.split('.')].reduce(
      (node: any, part) => node?.[part],
      require('@/messages/es.json'),
    );
    return typeof text === 'string' ? text : key;
  },
}));

describe('JobBoardPage keyword filter', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows every request when the search is empty', () => {
    render(<JobBoardPage />);
    expect(screen.getByText('Arreglar una canilla que pierde')).toBeTruthy();
    expect(screen.getByText('Pintar el living completo')).toBeTruthy();
  });

  it('debounces the input before filtering by trade name', async () => {
    render(<JobBoardPage />);
    const input = screen.getByPlaceholderText('Buscar por oficio, descripción o cliente...');

    fireEvent.change(input, { target: { value: 'plomer' } });

    // Not filtered yet: debounce window hasn't elapsed.
    expect(screen.getByText('Pintar el living completo')).toBeTruthy();

    act(() => {
      jest.advanceTimersByTime(300);
    });

    await waitFor(() => {
      expect(screen.queryByText('Pintar el living completo')).toBeNull();
    });
    expect(screen.getByText('Arreglar una canilla que pierde')).toBeTruthy();
  });

  it('matches case-insensitively on the client name', async () => {
    render(<JobBoardPage />);
    const input = screen.getByPlaceholderText('Buscar por oficio, descripción o cliente...');

    fireEvent.change(input, { target: { value: 'BRUNO' } });
    act(() => {
      jest.advanceTimersByTime(300);
    });

    await waitFor(() => {
      expect(screen.queryByText('Arreglar una canilla que pierde')).toBeNull();
    });
    expect(screen.getByText('Pintar el living completo')).toBeTruthy();
  });

  it('shows a distinct empty state when the filter matches nothing', async () => {
    render(<JobBoardPage />);
    const input = screen.getByPlaceholderText('Buscar por oficio, descripción o cliente...');

    fireEvent.change(input, { target: { value: 'electricidad' } });
    act(() => {
      jest.advanceTimersByTime(300);
    });

    await waitFor(() => {
      expect(screen.getByText('No encontramos resultados')).toBeTruthy();
    });
    // Distinct from the "no requests at all" empty state copy.
    expect(screen.queryByText('No hay trabajos disponibles')).toBeNull();
  });
});
