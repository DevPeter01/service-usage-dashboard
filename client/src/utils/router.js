import { useState, useEffect, useCallback } from 'react';

export function parseRoute(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';

  if (clean === '/') {
    return {
      page: 'overview',
      navId: 'overview',
      title: 'Service Usage Dashboard',
      description: 'Monitor usage, reliability and performance across your services.',
      breadcrumbs: [
        { label: 'Overview', path: '/' },
        { label: 'Service Usage', path: '/' },
      ],
    };
  }

  if (clean === '/services') {
    return {
      page: 'services',
      navId: 'services',
      title: 'Service Directory',
      description: 'Inspect health, request volume, latency, and cost for every service.',
      breadcrumbs: [
        { label: 'Overview', path: '/' },
        { label: 'Services', path: '/services' },
      ],
    };
  }

  if (clean.startsWith('/services/')) {
    const rawName = clean.slice('/services/'.length);
    const serviceName = decodeURIComponent(rawName);
    return {
      page: 'service-detail',
      navId: 'services',
      serviceName,
      title: serviceName,
      description: `Detailed telemetry, regional breakdown, and daily records for ${serviceName}.`,
      breadcrumbs: [
        { label: 'Overview', path: '/' },
        { label: 'Services', path: '/services' },
        { label: serviceName, path: clean },
      ],
    };
  }

  if (clean === '/performance') {
    return {
      page: 'performance',
      navId: 'performance',
      title: 'Service Performance',
      description: 'Identify high error-rate and high-latency services across the dataset.',
      breadcrumbs: [
        { label: 'Overview', path: '/' },
        { label: 'Performance', path: '/performance' },
      ],
    };
  }

  if (clean === '/analytics') {
    return {
      page: 'analytics',
      navId: 'analytics',
      title: 'Usage Analytics',
      description: 'Analyze daily volume, regional traffic distribution, and infrastructure spend.',
      breadcrumbs: [
        { label: 'Overview', path: '/' },
        { label: 'Usage Analytics', path: '/analytics' },
      ],
    };
  }

  if (clean === '/data-quality') {
    return {
      page: 'data-quality',
      navId: 'data-quality',
      title: 'Data Quality',
      description: 'Inspect dataset anomalies, normalization rules, and processing transparency.',
      breadcrumbs: [
        { label: 'Overview', path: '/' },
        { label: 'Data Quality', path: '/data-quality' },
      ],
    };
  }

  return {
    page: 'overview',
    navId: 'overview',
    title: 'Service Usage Dashboard',
    description: 'Monitor usage, reliability and performance across your services.',
    breadcrumbs: [
      { label: 'Overview', path: '/' },
      { label: 'Service Usage', path: '/' },
    ],
  };
}

export function useAppRouter() {
  const [pathname, setPathname] = useState(() => window.location.pathname || '/');

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextPath) => {
    const normalized = nextPath || '/';
    if (window.location.pathname === normalized) return;
    window.history.pushState({}, '', normalized);
    setPathname(normalized);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return {
    pathname,
    route: parseRoute(pathname),
    navigate,
  };
}
