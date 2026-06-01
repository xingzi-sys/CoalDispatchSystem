import { RouterProvider } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import router from './router';
import { MapProvider } from '../features/map/MapRegister';

function App() {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#1890ff',
          borderRadius: 4,
        },
      }}
    >
      <MapProvider>
        <RouterProvider router={router} />
      </MapProvider>
    </ConfigProvider>
  );
}

export default App;
