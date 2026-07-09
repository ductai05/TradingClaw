import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import com.kms.katalon.core.testobject.TestObject
import com.kms.katalon.core.testobject.ConditionType
import internal.GlobalVariable as GlobalVariable

TestObject makeTO(String xpath) { TestObject to = new TestObject(); to.addProperty("xpath", ConditionType.EQUALS, xpath); return to }

WebUI.openBrowser(GlobalVariable.BASE_URL + '/')
WebUI.maximizeWindow()
WebUI.setText(makeTO("//input[@name='email']"), GlobalVariable.E2E_LOGIN_EMAIL)
WebUI.setText(makeTO("//input[@name='password']"), GlobalVariable.E2E_LOGIN_PASSWORD)
WebUI.click(makeTO("//button[contains(text(), 'Sign in')]"))

WebUI.waitForElementPresent(makeTO("//a[contains(text(), 'Dashboard')]"), 10)
WebUI.click(makeTO("//a[contains(text(), 'Dashboard')]"))

// E2E mock: Simulate backend pushing a realtime alert to the frontend via our test hook
// Delay slightly to ensure app has loaded and is ready for the event
WebUI.delay(2)
WebUI.executeJavaScript("if (window.__E2E_MOCK_ALERT__) window.__E2E_MOCK_ALERT__('Mock: BTCUSDT stop loss triggered');", [])

WebUI.waitForElementPresent(makeTO("//*[contains(@class, 'toast') or contains(text(), 'triggered') or contains(text(), 'price break')]"), 60)
WebUI.verifyElementPresent(makeTO("//*[contains(@class, 'toast') or contains(text(), 'triggered') or contains(text(), 'price break')]"), 5)
WebUI.closeBrowser()
