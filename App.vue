<script>
	import { useUserStore } from './store/user.js'
import { useThemeStore } from './store/theme.js'
  import { ref } from 'vue';
  const keepAlive = uni.requireNativePlugin('Ba-KeepAlive')
  // --- 保活相关配置数据 ---
	const keepAliveConfig = {
		channelId: 'Ba-KeepAlive',
		channelName: "Ba-KeepAlive",
		title: "Lookus正在后台运行",
		content: "点击查看详情",
	};
	const dataResult = ref("");
  // --- 保活相关方法 ---
	const registerKeepAlive = () => {
		keepAlive.register(keepAliveConfig, (res) => {
			console.log('保活插件注册结果:', res);
			// 通常在 App.vue 启动时不建议弹 Toast，除非是调试需要
		});
	};

	const isKeepAliveRunning = () => {
		keepAlive.isRunning((res) => {
			console.log('保活运行状态:', res);
		});
	};
	export default {
		onLaunch: async function() {
      uni.getPushClientId({
          success: (res) => {
              let push_clientid = res.cid
              console.log('客户端推送标识cid:',push_clientid)
          },
          fail(err) {
              console.log(err)
          }
      })

			console.log('App Launch')

			const systemInfo = uni.getSystemInfoSync()
			const statusBarHeight = systemInfo.statusBarHeight || 20
			console.log('状态栏高度:', statusBarHeight)

			getApp().globalData = {
				statusBarHeight: statusBarHeight
			}

			const themeStore = useThemeStore()
			themeStore.init()
      uni.hideTabBar({
        animation: false
      })

			const userStore = useUserStore()
			await userStore.init()

      // 监听推送消息
      uni.onPushMessage((res) => {
        console.log("收到推送消息：", res);
        if (res.type === 'click' || res.type === 'notification') {
          // 当用户点击通知时，跳转到聊天页面
          console.log("用户点击了通知，准备跳转到聊天页面");
          uni.switchTab({
            url: '/pages/chat/chat',
            success: () => {
              console.log("成功跳转到聊天页面");
            },
            fail: (err) => {
              console.error("跳转到聊天页面失败：", err);
            }
          });
        }
      });

      registerKeepAlive();
		},
		onShow: async function() {
			console.log('App Show')
			const themeStore = useThemeStore()
			themeStore.applyThemeToDom()
      uni.hideTabBar({
        animation: false
      })
      isKeepAliveRunning();
		},
		onHide: function() {
			console.log('App Hide')
		}
	}
</script>

<style>
	page {
		--color-primary: #5E7763;
		--color-primary-container: #E7F0E8;
		--color-on-primary: #FFFFFF;
		--color-on-primary-container: #324735;
		--color-secondary: #708575;
		--color-secondary-container: #EEF5EF;
		--color-on-secondary: #FFFFFF;
		--color-on-secondary-container: #3A4A3C;
		--color-tertiary: #8C9C91;
		--color-tertiary-container: #F0F5F1;
		--color-on-tertiary: #FFFFFF;
		--color-on-tertiary-container: #465148;
		--color-error: #C75B5B;
		--color-error-container: #FCE7E7;
		--color-on-error: #FFFFFF;
		--color-on-error-container: #7D2C2C;
		--color-background: #F8F8F8;
		--color-on-background: #1F1F1F;
		--color-surface: #FFFFFF;
		--color-on-surface: #1F1F1F;
		--color-surface-variant: #F2F2F2;
		--color-on-surface-variant: #999999;
		--color-outline: #D6D6D6;
		--color-outline-variant: #EEEEEE;
		--color-shadow: #111111;
		--color-scrim: #000000;
		--color-inverse-surface: #2A2A2A;
		--color-inverse-on-surface: #FFFFFF;
		--color-inverse-primary: #D5E3D6;

		background-color: #F8F8F8;
		color: #1F1F1F;
		font-family: "SF Pro Display", "SF Pro Text", -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
	}

	page[data-theme="dark"] {
		--color-primary: #D5E3D6;
		--color-primary-container: #304034;
		--color-on-primary: #243027;
		--color-on-primary-container: #E7F0E8;
		--color-secondary: #D9E2DA;
		--color-secondary-container: #364038;
		--color-on-secondary: #253026;
		--color-on-secondary-container: #EEF5EF;
		--color-tertiary: #D3DDD5;
		--color-tertiary-container: #3B453D;
		--color-on-tertiary: #283128;
		--color-on-tertiary-container: #F0F5F1;
		--color-error: #FFB4AB;
		--color-error-container: #5B2020;
		--color-on-error: #602D2D;
		--color-on-error-container: #FCE7E7;
		--color-background: #111214;
		--color-on-background: #F5F5F5;
		--color-surface: #1A1C1F;
		--color-on-surface: #F5F5F5;
		--color-surface-variant: #24272B;
		--color-on-surface-variant: #A1A1AA;
		--color-outline: #3C4047;
		--color-outline-variant: #2F3338;
		background-color: #111214;
		color: #F5F5F5;
	}

	page[data-theme="light"] {
		--color-primary: #5E7763;
		--color-primary-container: #E7F0E8;
		--color-on-primary: #FFFFFF;
		--color-on-primary-container: #324735;
		--color-secondary: #708575;
		--color-secondary-container: #EEF5EF;
		--color-on-secondary: #FFFFFF;
		--color-on-secondary-container: #3A4A3C;
		--color-tertiary: #8C9C91;
		--color-tertiary-container: #F0F5F1;
		--color-on-tertiary: #FFFFFF;
		--color-on-tertiary-container: #465148;
		--color-error: #C75B5B;
		--color-error-container: #FCE7E7;
		--color-on-error: #FFFFFF;
		--color-on-error-container: #7D2C2C;
		--color-background: #F8F8F8;
		--color-on-background: #1F1F1F;
		--color-surface: #FFFFFF;
		--color-on-surface: #1F1F1F;
		--color-surface-variant: #F2F2F2;
		--color-on-surface-variant: #999999;
		--color-outline: #D6D6D6;
		--color-outline-variant: #EEEEEE;
		background-color: #F8F8F8;
		color: #1F1F1F;
	}
</style>
