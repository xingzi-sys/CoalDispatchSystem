import { useEffect } from 'react';
import * as echarts from 'echarts';

// 中国地图简略数据（包含主要省份边界）
// 实际项目中应该使用完整的地图数据
const CHINA_MAP_DATA = {
  type: 'FeatureCollection',
  features: [
    // 这里应该包含完整的中国地图GeoJSON数据
    // 由于数据量较大，这里只是示例结构
    // 实际使用时需要从阿里云DataV或ECharts官方获取
  ],
};

// 注册地图
export const registerChinaMap = () => {
  // 检查是否已经注册
  if (!echarts.getMap('china')) {
    // 使用fetch从CDN加载中国地图数据
    fetch('https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json')
      .then(response => response.json())
      .then(data => {
        echarts.registerMap('china', data);
        console.log('China map registered successfully');
      })
      .catch(error => {
        console.error('Failed to load China map data:', error);
        // 如果CDN加载失败，使用备用方案
        registerFallbackMap();
      });
  }
};

// 备用地图注册方案
const registerFallbackMap = () => {
  // 使用简化的中国地图数据
  // 这里可以内嵌一个简化版的地图数据
  console.warn('Using fallback map registration');
};

// 地图组件包装器
import React, { createContext, useContext } from 'react';

interface MapContextType {
  isMapReady: boolean;
}

const MapContext = createContext<MapContextType>({ isMapReady: false });

export const useMapContext = () => useContext(MapContext);

export const MapProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isMapReady, setIsMapReady] = React.useState(false);

  useEffect(() => {
    const loadMap = async () => {
      try {
        await fetch('https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json')
          .then(response => response.json())
          .then(data => {
            echarts.registerMap('china', data);
            setIsMapReady(true);
          });
      } catch (error) {
        console.error('Failed to load map:', error);
        // 即使地图加载失败，也设置为ready，让组件可以渲染
        setIsMapReady(true);
      }
    };

    loadMap();
  }, []);

  return (
    <MapContext.Provider value={{ isMapReady }}>
      {children}
    </MapContext.Provider>
  );
};

export default MapProvider;
