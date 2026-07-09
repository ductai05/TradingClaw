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

WebUI.navigateToUrl(GlobalVariable.BASE_URL + '/bots')

WebUI.waitForElementPresent(makeTO("(//div[@role='button' and .//p[contains(text(), 'Trailing Stop') or contains(text(), 'OCO')]])[1]"), 10)
WebUI.click(makeTO("(//div[@role='button' and .//p[contains(text(), 'Trailing Stop') or contains(text(), 'OCO')]])[1]"))

WebUI.waitForElementPresent(makeTO("//button[contains(text(), 'Stop simulation') or contains(text(), 'Stopping')]"), 10)
WebUI.click(makeTO("//button[contains(text(), 'Stop simulation') or contains(text(), 'Stopping')]"))

WebUI.waitForElementPresent(makeTO("//*[contains(text(), 'stopped') or contains(text(), 'Stopped')]"), 10)
WebUI.verifyElementPresent(makeTO("//*[contains(text(), 'stopped') or contains(text(), 'Stopped')]"), 5)
WebUI.closeBrowser()

