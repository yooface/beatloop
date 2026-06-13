import { useEffect, useState } from 'react';
import { Button, Card, Form, InputNumber, message } from 'antd';
import { SaveOutlined } from '@ant-design/icons';
import { fetchSystemSettings, updateSystemSettings, type SystemSettingsData } from '../services/admin-api';
import './SystemSettings.scss';

const DEFAULT_SETTINGS: SystemSettingsData = {
  guestDailyGenerationLimit: 1,
  freeUserDailyGenerationLimit: 2,
  guestHistoryGroupLimit: 5,
  deepseekFlashCacheHitInputCnyPerMTokens: 0.02,
  deepseekFlashCacheMissInputCnyPerMTokens: 1,
  deepseekFlashOutputCnyPerMTokens: 2,
  deepseekProCacheHitInputCnyPerMTokens: 0.025,
  deepseekProCacheMissInputCnyPerMTokens: 3,
  deepseekProOutputCnyPerMTokens: 6,
};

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
      <div className="system-settings__header">
        <div>
          <h2 className="system-settings__title">系统设置</h2>
          <p className="system-settings__sub">集中管理生成额度、游客历史等运行参数，后续可以继续扩展更多开关。</p>
        </div>
        <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={handleSave}>
          保存设置
        </Button>
      </div>

      <Card loading={loading} className="system-settings__card" title="生成与游客限制">
        <Form
          form={form}
          layout="vertical"
          initialValues={DEFAULT_SETTINGS}
          className="system-settings__form"
        >
          <Form.Item
            label="游客每日免费生成次数"
            name="guestDailyGenerationLimit"
            extra="未登录用户每天可以调用 AI 生成的次数。设置为 0 表示游客不能生成。"
            rules={[{ required: true, message: '请输入游客每日生成次数' }]}
          >
            <InputNumber min={0} max={9999} precision={0} style={{ width: 220 }} />
          </Form.Item>

          <Form.Item
            label="免费用户每日生成次数"
            name="freeUserDailyGenerationLimit"
            extra="当前系统还没有付费用户概念，所以所有登录用户先按免费用户处理。"
            rules={[{ required: true, message: '请输入免费用户每日生成次数' }]}
          >
            <InputNumber min={0} max={9999} precision={0} style={{ width: 220 }} />
          </Form.Item>

          <Form.Item
            label="游客历史记录组数"
            name="guestHistoryGroupLimit"
            extra="限制未登录用户本地历史最多保留几次生成。Beat 灵感一次生成的多条结果算 1 组。"
            rules={[{ required: true, message: '请输入游客历史记录组数' }]}
          >
            <InputNumber min={0} max={9999} precision={0} style={{ width: 220 }} />
          </Form.Item>
          <Form.Item
            label="DeepSeek v4-flash 缓存命中输入单价"
            name="deepseekFlashCacheHitInputCnyPerMTokens"
            extra="单位：CNY / 1M tokens，用于后台估算金额消耗。"
            rules={[{ required: true, message: '请输入 DeepSeek v4-flash 缓存命中输入单价' }]}
          >
            <InputNumber min={0} max={9999} precision={4} step={0.01} style={{ width: 220 }} />
          </Form.Item>

          <Form.Item
            label="DeepSeek v4-flash 缓存未命中输入单价"
            name="deepseekFlashCacheMissInputCnyPerMTokens"
            extra="单位：CNY / 1M tokens，用于后台估算金额消耗。"
            rules={[{ required: true, message: '请输入 DeepSeek v4-flash 缓存未命中输入单价' }]}
          >
            <InputNumber min={0} max={9999} precision={4} step={0.01} style={{ width: 220 }} />
          </Form.Item>

          <Form.Item
            label="DeepSeek v4-flash 输出单价"
            name="deepseekFlashOutputCnyPerMTokens"
            extra="单位：CNY / 1M tokens，用于后台估算金额消耗。"
            rules={[{ required: true, message: '请输入 DeepSeek v4-flash 输出单价' }]}
          >
            <InputNumber min={0} max={9999} precision={4} step={0.01} style={{ width: 220 }} />
          </Form.Item>

          <Form.Item
            label="DeepSeek v4-pro 缓存命中输入单价"
            name="deepseekProCacheHitInputCnyPerMTokens"
            extra="单位：CNY / 1M tokens，用于后台估算金额消耗。"
            rules={[{ required: true, message: '请输入 DeepSeek v4-pro 缓存命中输入单价' }]}
          >
            <InputNumber min={0} max={9999} precision={4} step={0.01} style={{ width: 220 }} />
          </Form.Item>

          <Form.Item
            label="DeepSeek v4-pro 缓存未命中输入单价"
            name="deepseekProCacheMissInputCnyPerMTokens"
            extra="单位：CNY / 1M tokens，用于后台估算金额消耗。"
            rules={[{ required: true, message: '请输入 DeepSeek v4-pro 缓存未命中输入单价' }]}
          >
            <InputNumber min={0} max={9999} precision={4} step={0.01} style={{ width: 220 }} />
          </Form.Item>

          <Form.Item
            label="DeepSeek v4-pro 输出单价"
            name="deepseekProOutputCnyPerMTokens"
            extra="单位：CNY / 1M tokens，用于后台估算金额消耗。"
            rules={[{ required: true, message: '请输入 DeepSeek v4-pro 输出单价' }]}
          >
            <InputNumber min={0} max={9999} precision={4} step={0.01} style={{ width: 220 }} />
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
