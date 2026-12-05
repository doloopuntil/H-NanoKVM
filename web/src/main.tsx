import React, { Suspense } from 'react';
import { StyleProvider } from '@ant-design/cssinjs';
import { ConfigProvider, Spin, theme } from 'antd';
import ReactDOM from 'react-dom/client';
import { ErrorBoundary } from 'react-error-boundary';
import { RouterProvider } from 'react-router-dom';

import { MainError } from './components/main-error.tsx';
import { router } from './router';

import './i18n';
import './assets/styles/index.css';

const renderApp = () => {
  // Tooltips and Popconfirms share the spotlight colour; antd's own default (#424242) is lighter
  // than the Settings panel needs, so they take the next step down, its secondary border grey.
  const darkTokens = theme.getDesignToken({ algorithm: theme.darkAlgorithm });

  const themeConfig = {
    algorithm: theme.darkAlgorithm,
    token: { colorBgSpotlight: darkTokens.colorBorderSecondary },
    components: {
      Collapse: {
        headerPadding: 0,
        contentPadding: 0
      }
    }
  };

  // static message/notification/Modal.confirm render outside the provider tree. Without the
  // layer, the styles they add would sit outside every cascade layer and beat Tailwind's
  // utilities, turning the grey links blue.
  ConfigProvider.config({
    theme: themeConfig,
    holderRender: (children) => (
      <StyleProvider layer>
        <ConfigProvider theme={themeConfig}>{children}</ConfigProvider>
      </StyleProvider>
    )
  });

  return ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <Suspense
        fallback={
          <div className="flex h-screen w-screen items-center justify-center">
            <Spin size="large" />
          </div>
        }
      >
        <ErrorBoundary FallbackComponent={MainError}>
          <StyleProvider layer>
            <ConfigProvider theme={themeConfig}>
              <RouterProvider router={router} />
            </ConfigProvider>
          </StyleProvider>
        </ErrorBoundary>
      </Suspense>
    </React.StrictMode>
  );
};

if (import.meta.env.MODE === 'mocked') {
  const { worker } = await import('./mocks/browser');
  worker.start().then(renderApp);
} else {
  renderApp();
}
