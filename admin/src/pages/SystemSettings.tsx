import { useEffect, useState } from 'react';
import { Button, Card, Form, InputNumber, Switch, message } from 'antd';
import { SaveOutlined } from '@ant-design/icons';
import { fetchSystemSettings, updateSystemSettings, type SystemSettingsData } from '../services/admin-api';
import './SystemSettings.scss';

const DEFAULT_SETTINGS: SystemSettingsData = {
  guestDailyGenerationLimit: 1,
  freeUserDailyGenerationLimit: 2,
  guestHistoryGroupLimit: 5,
  hideCompleteBeatMode: false,
  beatIdeaGenerationCount: 6,
  deepseekFlashCacheHitInputCnyPerMTokens: 0.02,
  deepseekFlashCacheMissInputCnyPerMTokens: 1,
  deepseekFlashOutputCnyPerMTokens: 2,
  deepseekProCacheHitInputCnyPerMTokens: 0.025,
  deepseekProCacheMissInputCnyPerMTokens: 3,
  deepseekProOutputCnyPerMTokens: 6,
};

const moneyInput = (
  <InputNumber min={0} max={9999} precision={4} step={0.01} addonAfter="CNY / 1M tokens" />
);

export default function SystemSettings() {
  const [form] = Form.useForm<SystemSettingsData>();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchSystemSettings();
      form.setFieldsValue(data.settings);
    } catch (error: any) {
      message.error(error.message || '设置加载失败');
      form.setFieldsValue(DEFAULT_SETTINGS);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSave = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      const data = await updateSystemSettings(values);
      form.setFieldsValue(data.settings);
      message.success('系统设置已保存');
    } catch (error: any) {
      message.error(error.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="system-settings">
      <div className="admin-page-header">
        <div className="admin-page-header__heading">
          <h2 className="admin-page-header__title">系统设置</h2>
          <span className="admin-page-header__meta">集中管理产品开关、免费额度和模型成本参数。</span>
        </div>
        <div className="admin-page-header__actions">
          <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={handleSave}>
            保存设置
          </Button>
        </div>
      </div>

      <Form
        form={form}
        layout="vertical"
        initialValues={DEFAULT_SETTINGS}
        className="system-settings__form"
      >
        <div className="system-settings__grid">
          <Card loading={loading} className="system-settings__card" title="产品功能">
            <Form.Item
              label="隐藏完整 Beat 模式"
              name="hideCompleteBeatMode"
              valuePropName="checked"
              extra="开启后，客户端会隐藏完整 Beat 生成入口、导航入口和历史记录中的完整 Beat 分类。"
            >
              <Switch checkedChildren="隐藏" unCheckedChildren="显示" />
            </Form.Item>

            <Form.Item
              label="Beat 灵感一次生成条数"
              name="beatIdeaGenerationCount"
              extra="控制每次生成返回多少条 Beat 灵感。数量越大，生成时间和 Token 消耗通常越高。"
              rules={[{ required: true, message: '请输入 Beat 灵感生成条数' }]}
            >
              <InputNumber min={1} max={12} precision={0} addonAfter="条" />
            </Form.Item>
          </Card>

          <Card loading={loading} className="system-settings__card" title="免费额度">
            <div className="system-settings__fields system-settings__fields--limits">
              <Form.Item
                label="游客每日生成额度"
                name="guestDailyGenerationLimit"
                extra="未登录用户每天可调用 AI 生成的次数。设置为 0 表示游客不能生成。"
                rules={[{ required: true, message: '请输入游客每日生成额度' }]}
              >
                <InputNumber min={0} max={9999} precision={0} />
              </Form.Item>

              <Form.Item
                label="免费用户每日生成额度"
                name="freeUserDailyGenerationLimit"
                extra="当前系统还没有付费用户概念，登录用户先按免费用户处理。"
                rules={[{ required: true, message: '请输入免费用户每日生成额度' }]}
              >
                <InputNumber min={0} max={9999} precision={0} />
              </Form.Item>

              <Form.Item
                label="游客历史记录组数"
                name="guestHistoryGroupLimit"
                extra="限制未登录用户本地历史最多保留几次生成。Beat 灵感一次生成的多条结果算 1 组。"
                rules={[{ required: true, message: '请输入游客历史记录组数' }]}
              >
                <InputNumber min={0} max={9999} precision={0} />
              </Form.Item>
            </div>
          </Card>

          <Card loading={loading} className="system-settings__card system-settings__card--wide" title="DeepSeek 成本估算">
            <div className="system-settings__price-grid">
              <section>
                <h3>v4-flash</h3>
                <Form.Item
                  label="缓存命中输入单价"
                  name="deepseekFlashCacheHitInputCnyPerMTokens"
                  rules={[{ required: true, message: '请输入 v4-flash 缓存命中输入单价' }]}
                >
                  {moneyInput}
                </Form.Item>
                <Form.Item
                  label="缓存未命中输入单价"
                  name="deepseekFlashCacheMissInputCnyPerMTokens"
                  rules={[{ required: true, message: '请输入 v4-flash 缓存未命中输入单价' }]}
                >
                  {moneyInput}
                </Form.Item>
                <Form.Item
                  label="输出单价"
                  name="deepseekFlashOutputCnyPerMTokens"
                  rules={[{ required: true, message: '请输入 v4-flash 输出单价' }]}
                >
                  {moneyInput}
                </Form.Item>
              </section>

              <section>
                <h3>v4-pro</h3>
                <Form.Item
                  label="缓存命中输入单价"
                  name="deepseekProCacheHitInputCnyPerMTokens"
                  rules={[{ required: true, message: '请输入 v4-pro 缓存命中输入单价' }]}
                >
                  {moneyInput}
                </Form.Item>
                <Form.Item
                  label="缓存未命中输入单价"
                  name="deepseekProCacheMissInputCnyPerMTokens"
                  rules={[{ required: true, message: '请输入 v4-pro 缓存未命中输入单价' }]}
                >
                  {moneyInput}
                </Form.Item>
                <Form.Item
                  label="输出单价"
                  name="deepseekProOutputCnyPerMTokens"
                  rules={[{ required: true, message: '请输入 v4-pro 输出单价' }]}
                >
                  {moneyInput}
                </Form.Item>
              </section>
            </div>
          </Card>
        </div>
      </Form>
    </div>
  );
}
